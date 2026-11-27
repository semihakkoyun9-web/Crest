import { create } from 'zustand';
import { User, signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import { auth, googleProvider, db } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { exportAllData, importAllData, BackupData, getDeletedTombstones } from '../db/queries';

interface AuthState {
  user: User | null;
  loading: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  error: string | null;

  initAuth: () => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  smartSync: (options?: { force?: boolean }) => Promise<boolean>;
  syncToCloud: () => Promise<boolean>;
  syncFromCloud: () => Promise<boolean>;
}

let authInitialized = false;
let pendingFollowUpSync = false;

/**
 * Merges two entity lists using timestamps and tombstones for conflict resolution.
 * Supports updated_at, created_at, and completed_at (for daily_task_logs).
 */
const mergeEntityList = <T extends { id: string; created_at?: string; updated_at?: string; completed_at?: string }>(
  localList: T[] = [],
  cloudList: T[] = [],
  tombstones: Record<string, string>
): T[] => {
  const map = new Map<string, T>();

  const getTimestamp = (item: T) =>
    new Date(item.updated_at || item.created_at || item.completed_at || '1970-01-01').getTime();

  // 1. Process cloud items
  for (const item of cloudList) {
    if (!item || !item.id) continue;
    const delTime = tombstones[item.id];
    const itemMs = getTimestamp(item);
    if (delTime && new Date(delTime).getTime() >= itemMs) {
      continue;
    }
    map.set(item.id, item);
  }

  // 2. Process local items
  for (const item of localList) {
    if (!item || !item.id) continue;
    const delTime = tombstones[item.id];
    const itemMs = getTimestamp(item);
    if (delTime && new Date(delTime).getTime() >= itemMs) {
      continue;
    }

    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
    } else if (itemMs >= getTimestamp(existing)) {
      map.set(item.id, item);
    }
  }

  return Array.from(map.values());
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: true,
  isSyncing: false,
  lastSyncedAt: localStorage.getItem('crest_last_synced_at') || null,
  error: null,

  initAuth: () => {
    if (authInitialized) return;
    authInitialized = true;

    onAuthStateChanged(auth, async (user) => {
      set({ user, loading: false });
      if (user) {
        setTimeout(() => {
          get().smartSync({ force: true });
        }, 600);
      }
    });
  },

  signInWithGoogle: async () => {
    try {
      set({ loading: true, error: null });
      const result = await signInWithPopup(auth, googleProvider);
      set({ user: result.user, loading: false });

      await get().smartSync({ force: true });
    } catch (err: any) {
      console.error('Google Sign In Error:', err);
      set({ error: err.message || 'Giriş yapılamadı', loading: false });
      throw err;
    }
  },

  signOut: async () => {
    try {
      await firebaseSignOut(auth);
      set({ user: null });
    } catch (err: any) {
      console.error('Sign Out Error:', err);
      set({ error: err.message });
    }
  },

  smartSync: async (options?: { force?: boolean }) => {
    const { user, isSyncing, lastSyncedAt } = get();
    if (!user) return false;
    if (isSyncing) {
      if (options?.force) {
        pendingFollowUpSync = true;
      }
      return false;
    }

    // Throttle passive syncs (minimum 15 seconds between runs unless forced)
    if (!options?.force && lastSyncedAt) {
      const elapsedMs = Date.now() - new Date(lastSyncedAt).getTime();
      if (elapsedMs < 15000) {
        return true;
      }
    }

    try {
      set({ isSyncing: true, error: null });

      // 1. Fetch cloud snapshot FIRST so network latency doesn't make localData stale
      const userDocRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(userDocRef);

      // 2. Read the FRESHEST local data & tombstones AFTER network fetch completes
      const localData = await exportAllData();
      const localTombstones = getDeletedTombstones();
      const now = new Date().toISOString();

      if (!docSnap.exists()) {
        await setDoc(userDocRef, {
          updatedAt: now,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          data: JSON.stringify(localData),
          tombstones: localTombstones,
        });

        localStorage.setItem('crest_last_synced_at', now);
        set({ isSyncing: false, lastSyncedAt: now });
        return true;
      }

      const cloudDoc = docSnap.data();
      const cloudData: BackupData | null = cloudDoc.data ? JSON.parse(cloudDoc.data) : null;
      const cloudTombstones: Record<string, string> = cloudDoc.tombstones || {};

      if (!cloudData) {
        await setDoc(userDocRef, {
          updatedAt: now,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          data: JSON.stringify(localData),
          tombstones: localTombstones,
        }, { merge: true });

        localStorage.setItem('crest_last_synced_at', now);
        set({ isSyncing: false, lastSyncedAt: now });
        return true;
      }

      // 3. Merge tombstones (union of deleted items)
      const mergedTombstones: Record<string, string> = { ...localTombstones };
      for (const [id, time] of Object.entries(cloudTombstones)) {
        if (!mergedTombstones[id] || new Date(time).getTime() > new Date(mergedTombstones[id]).getTime()) {
          mergedTombstones[id] = time;
        }
      }
      localStorage.setItem('crest_deleted_tombstones', JSON.stringify(mergedTombstones));

      // 4. Bi-directional merge of all entities
      const mergedGoals = mergeEntityList(localData.goals, cloudData.goals, mergedTombstones);
      const mergedGoalLogs = mergeEntityList(localData.goal_logs, cloudData.goal_logs, mergedTombstones);
      const mergedNotes = mergeEntityList(localData.notes, cloudData.notes, mergedTombstones);
      const mergedNotebooks = mergeEntityList(localData.notebooks || [], cloudData.notebooks || [], mergedTombstones);
      const mergedJournalPages = mergeEntityList(localData.journal_pages, cloudData.journal_pages, mergedTombstones);
      const mergedDailyTasks = mergeEntityList(localData.daily_tasks || [], cloudData.daily_tasks || [], mergedTombstones);
      const mergedDailyTaskLogs = mergeEntityList(localData.daily_task_logs || [], cloudData.daily_task_logs || [], mergedTombstones);

      const mergedStats = {
        id: 'main',
        completed_goals: mergedGoals.filter((g) => g.status === 'completed').length,
      };

      const mergedSettings = localData.journal_settings || cloudData.journal_settings;

      const mergedBackupData: BackupData = {
        version: 3,
        exported_at: now,
        goals: mergedGoals,
        goal_logs: mergedGoalLogs,
        notes: mergedNotes,
        notebooks: mergedNotebooks,
        journal_pages: mergedJournalPages,
        daily_tasks: mergedDailyTasks,
        daily_task_logs: mergedDailyTaskLogs,
        journal_settings: mergedSettings,
        stats: mergedStats,
      };

      // 5. Write merged data atomically to local IndexedDB
      await importAllData(mergedBackupData);

      // 6. Write merged data & tombstones to cloud
      await setDoc(userDocRef, {
        updatedAt: now,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        data: JSON.stringify(mergedBackupData),
        tombstones: mergedTombstones,
      }, { merge: true });

      localStorage.setItem('crest_last_synced_at', now);
      set({ isSyncing: false, lastSyncedAt: now });

      // 7. Notify UI stores to refresh their displayed data
      window.dispatchEvent(new CustomEvent('crest:data-synced'));

      return true;
    } catch (err: any) {
      console.error('Smart Sync Error:', err);
      set({ isSyncing: false, error: err.message || 'Senkronizasyon hatası' });
      return false;
    } finally {
      if (pendingFollowUpSync) {
        pendingFollowUpSync = false;
        setTimeout(() => {
          get().smartSync({ force: true });
        }, 800);
      }
    }
  },

  syncToCloud: async () => {
    return await get().smartSync({ force: true });
  },

  syncFromCloud: async () => {
    return await get().smartSync({ force: true });
  },
}));

// Automatic background sync listeners for instant & reliable multi-device harmony
if (typeof window !== 'undefined') {
  let passiveTimer: ReturnType<typeof setTimeout> | null = null;
  let localChangeTimer: ReturnType<typeof setTimeout> | null = null;

  const triggerPassiveSync = () => {
    if (passiveTimer) clearTimeout(passiveTimer);
    passiveTimer = setTimeout(() => {
      const state = useAuthStore.getState();
      if (state.user && !state.isSyncing) {
        state.smartSync();
      }
    }, 1200);
  };

  // Debounced auto-sync whenever ANY local note, goal, task, notebook, or page changes!
  window.addEventListener('crest:local-change', () => {
    if (localChangeTimer) clearTimeout(localChangeTimer);
    localChangeTimer = setTimeout(() => {
      const state = useAuthStore.getState();
      if (state.user) {
        state.smartSync({ force: true });
      }
    }, 2500);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      triggerPassiveSync();
    }
  });

  window.addEventListener('focus', triggerPassiveSync);
  window.addEventListener('online', () => {
    const state = useAuthStore.getState();
    if (state.user) state.smartSync({ force: true });
  });

  // Periodic background check every 60 seconds
  setInterval(() => {
    const state = useAuthStore.getState();
    if (state.user && !state.isSyncing && document.visibilityState === 'visible') {
      state.smartSync();
    }
  }, 60000);
}
