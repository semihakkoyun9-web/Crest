import { create } from 'zustand';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIos: boolean;
  initPwa: () => void;
  installApp: () => Promise<'accepted' | 'dismissed' | 'ios' | 'installed' | 'manual'>;
}

let pwaInitialized = false;

const detectInstalled = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true
  );
};

const detectIos = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
};

export const usePwaStore = create<PwaState>((set, get) => ({
  deferredPrompt: null,
  isInstalled: detectInstalled(),
  isIos: detectIos(),

  initPwa: () => {
    if (pwaInitialized || typeof window === 'undefined') return;
    pwaInitialized = true;

    // Register Service Worker for offline PWA installability
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((err) => {
          console.warn('Service Worker registration skipped:', err);
        });
      });
      // Also attempt immediate registration if document already loaded
      if (document.readyState === 'complete') {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
    }

    // Capture Chrome / Edge / Android native install prompt
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      set({ deferredPrompt: e as BeforeInstallPromptEvent });
    });

    window.addEventListener('appinstalled', () => {
      set({ deferredPrompt: null, isInstalled: true });
    });
  },

  installApp: async () => {
    const { deferredPrompt, isInstalled, isIos } = get();
    if (isInstalled) return 'installed';

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        set({ deferredPrompt: null, isInstalled: true });
        return 'accepted';
      }
      return 'dismissed';
    }

    if (isIos) return 'ios';
    return 'manual';
  },
}));
