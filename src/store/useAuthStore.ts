import { create } from 'zustand';
import { User, signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import { auth, googleProvider, db } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { exportAllData, importAllData, BackupData } from '../db/queries';

interface AuthState {
  user: User | null;
  loading: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  error: string | null;
  
  initAuth: () => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  syncToCloud: () => Promise<boolean>;
  syncFromCloud: () => Promise<boolean>;
}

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
        // Otomatik bulut yedek senkronizasyonu kontrol edilebilir
      }
    });
  },

  signInWithGoogle: async () => {
    try {
      set({ loading: true, error: null });
      const result = await signInWithPopup(auth, googleProvider);
      set({ user: result.user, loading: false });
      
      // İlk girişte buluttan kontrol et, varsa geri yükle yoksa yerel veriyi buluta yaz
      await get().syncFromCloud();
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

  syncToCloud: async () => {
    const { user } = get();
    if (!user) return false;

    try {
      set({ isSyncing: true, error: null });
      const localData = await exportAllData();
      
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, {
        updatedAt: new Date().toISOString(),
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        data: JSON.stringify(localData)
      }, { merge: true });

      const syncTime = new Date().toISOString();
      localStorage.setItem('crest_last_synced_at', syncTime);
      set({ isSyncing: false, lastSyncedAt: syncTime });
      return true;
    } catch (err: any) {
      console.error('Sync To Cloud Error:', err);
      set({ isSyncing: false, error: err.message || 'Buluta kaydedilemedi' });
      return false;
    }
  },

  syncFromCloud: async () => {
    const { user } = get();
    if (!user) return false;

    try {
      set({ isSyncing: true, error: null });
      const userDocRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(userDocRef);

      if (docSnap.exists()) {
        const cloudData = docSnap.data();
        if (cloudData.data) {
          const parsedData: BackupData = JSON.parse(cloudData.data);
          await importAllData(parsedData);
          const syncTime = cloudData.updatedAt || new Date().toISOString();
          localStorage.setItem('crest_last_synced_at', syncTime);
          set({ isSyncing: false, lastSyncedAt: syncTime });
          return true;
        }
      } else {
        // Bulutta henüz veri yoksa, mevcut yerel veriyi buluta ilk kez yükle
        return await get().syncToCloud();
      }
      set({ isSyncing: false });
      return true;
    } catch (err: any) {
      console.error('Sync From Cloud Error:', err);
      set({ isSyncing: false, error: err.message || 'Buluttan geri yüklenemedi' });
      return false;
    }
  }
}));
