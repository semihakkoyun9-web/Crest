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

/**
 * Merges two entity lists using timestamps and tombstones for conflict resolution.
 * If an item was deleted on either device, it stays deleted.
 * If an item was edited on both devices, the newest edit wins.
 * If an item was added on either device, it is safely preserved.
 */
const mergeEntityList = <T extends { id: string; created_at?: string; updated_at?: string }>(
  localList: T[] = [],
  cloudList: T[] = [],
  tombstones: Record<string, string>
): T[] => {
  const map = new Map<string, T>();

  // 1. Process cloud items
  for (const item of cloudList) {
    if (!item || !item.id) continue;
    const delTime = tombstones[item.id];
    const itemTime = item.updated_at || item.created_at || '1970-01-01';
    if (delTime && new Date(delTime).getTime() >= new Date(itemTime).getTime()) {
      continue; // Item was deleted
    }
    map.set(item.id, item);
  }

  // 2. Process local items
  for (const item of localList) {
    if (!item || !item.id) continue;
    const delTime = tombstones[item.id];
    const itemTime = item.updated_at || item.created_at || '1970-01-01';
    if (delTime && new Date(delTime).getTime() >= new Date(itemTime).getTime()) {
      continue; // Item was deleted
    }

    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
    } else {
      // Exists in both: compare timestamps
      const existingTime = existing.updated_at || existing.created_at || '1970-01-01';
      if (new Date(itemTime).getTime() >= new Date(existingTime).getTime()) {
        map.set(item.id, item);
      }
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
    onAuthStateChanged(auth, async (user) => {
      set({ user, loading: false });
      if (user) {
        // Automatic cloud sync on app start
        setTimeout(() => {
          get().smartSync();
        }, 800);
      }
    });
  },

  signInWithGoogle: async () => {
    try {
      set({ loading: true, error: null });
      const result = await signInWithPopup(auth, googleProvider);
      set({ user: result.user, loading: false });
      
      // Perform initial smart merge upon login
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
    if (isSyncing) return false;

    // Throttle automatic syncs (minimum 15 seconds between runs unless forced)
    if (!options?.force && lastSyncedAt) {
      const elapsedMs = Date.now() - new Date(lastSyncedAt).getTime();
      if (elapsedMs < 15000) {
        return true;
      }
    }

    try {
      set({ isSyncing: true, error: null });

      const localData = await exportAllData();
      const localTombstones = getDeletedTombstones();

      const userDocRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(userDocRef);

      const now = new Date().toISOString();

      if (!docSnap.exists()) {
        // First cloud upload for this user
        await setDoc(userDocRef, {
          updatedAt: now,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          data: JSON.stringify(localData),
          tombstones: localTombstones
        });

        localStorage.setItem('crest_last_synced_at', now);
        set({ isSyncing: false, lastSyncedAt: now });
        return true;
      }

      const cloudDoc = docSnap.data();
      const cloudData: BackupData = cloudDoc.data ? JSON.parse(cloudDoc.data) : null;
      const cloudTombstones: Record<string, string> = cloudDoc.tombstones || {};

      if (!cloudData) {
        // Cloud has empty data, upload local data
        await setDoc(userDocRef, {
          updatedAt: now,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          data: JSON.stringify(localData),
          tombstones: localTombstones
        }, { merge: true });

        localStorage.setItem('crest_last_synced_at', now);
        set({ isSyncing: false, lastSyncedAt: now });
        return true;
      }

      // Merge tombstones (union of deleted items)
      const mergedTombstones: Record<string, string> = { ...localTombstones };
      for (const [id, time] of Object.entries(cloudTombstones)) {
        if (!mergedTombstones[id] || new Date(time).getTime() > new Date(mergedTombstones[id]).getTime()) {
          mergedTombstones[id] = time;
        }
      }
      localStorage.setItem('crest_deleted_tombstones', JSON.stringify(mergedTombstones));

      // Bi-directional merge of all entities
      const mergedGoals = mergeEntityList(localData.goals, cloudData.goals, mergedTombstones);
      const mergedGoalLogs = mergeEntityList(localData.goal_logs, cloudData.goal_logs, mergedTombstones);
      const mergedNotes = mergeEntityList(localData.notes, cloudData.notes, mergedTombstones);
      const mergedNotebooks = mergeEntityList(localData.notebooks || [], cloudData.notebooks || [], mergedTombstones);
      const mergedJournalPages = mergeEntityList(localData.journal_pages, cloudData.journal_pages, mergedTombstones);
      const mergedDailyTasks = mergeEntityList(localData.daily_tasks || [], cloudData.daily_tasks || [], mergedTombstones);
      const mergedDailyTaskLogs = mergeEntityList(localData.daily_task_logs || [], cloudData.daily_task_logs || [], mergedTombstones);

      const mergedStats = {
        id: 'main',
        completed_goals: Math.max(localData.stats?.completed_goals || 0, cloudData.stats?.completed_goals || 0)
      };

      const mergedSettings = cloudData.journal_settings || localData.journal_settings;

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
        stats: mergedStats
      };

      // 1. Write merged data to local DB
      await importAllData(mergedBackupData);

      // 2. Write merged data and tombstones to cloud
      await setDoc(userDocRef, {
        updatedAt: now,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        data: JSON.stringify(mergedBackupData),
        tombstones: mergedTombstones
      }, { merge: true });

      localStorage.setItem('crest_last_synced_at', now);
      set({ isSyncing: false, lastSyncedAt: now });

      // 3. Notify UI stores to refresh their displayed data
      window.dispatchEvent(new CustomEvent('crest:data-synced'));

      return true;
    } catch (err: any) {
      console.error('Smart Sync Error:', err);
      set({ isSyncing: false, error: err.message || 'Senkronizasyon hatası' });
      return false;
    }
  },

  syncToCloud: async () => {
    // Merges local and cloud seamlessly before backing up
    return await get().smartSync({ force: true });
  },

  syncFromCloud: async () => {
    // Merges local and cloud seamlessly before restoring
    return await get().smartSync({ force: true });
  }
}));

// Automatic background sync listeners for multi-device harmony
if (typeof window !== 'undefined') {
  let syncTimer: any = null;

  const triggerBackgroundSync = () => {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      const state = useAuthStore.getState();
      if (state.user && !state.isSyncing) {
        state.smartSync();
      }
    }, 1200);
  };

  // Sync when user returns to app tab / window
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      triggerBackgroundSync();
    }
  });

  window.addEventListener('focus', triggerBackgroundSync);
  window.addEventListener('online', triggerBackgroundSync);

  // Periodic background check every 60 seconds
  setInterval(() => {
    const state = useAuthStore.getState();
    if (state.user && !state.isSyncing && document.visibilityState === 'visible') {
      state.smartSync();
    }
  }, 60000);
}
