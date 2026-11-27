import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface ActiveConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

interface FeedbackState {
  toasts: ToastItem[];
  confirmDialog: ActiveConfirm | null;
  showToast: (message: string, type?: ToastType) => void;
  dismissToast: (id: string) => void;
  askConfirm: (options: ConfirmOptions | string) => Promise<boolean>;
  resolveConfirm: (value: boolean) => void;
}

export const useFeedbackStore = create<FeedbackState>((set, get) => ({
  toasts: [],
  confirmDialog: null,

  showToast: (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { id, message, type }],
    }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3000);
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  askConfirm: (options) => {
    return new Promise<boolean>((resolve) => {
      const normalized: ConfirmOptions =
        typeof options === 'string' ? { message: options } : options;
      set({
        confirmDialog: {
          ...normalized,
          resolve,
        },
      });
    });
  },

  resolveConfirm: (value) => {
    const current = get().confirmDialog;
    if (current) {
      current.resolve(value);
      set({ confirmDialog: null });
    }
  },
}));

// Imperative helpers for clean usage anywhere
export const showToast = (message: string, type: ToastType = 'info') =>
  useFeedbackStore.getState().showToast(message, type);

export const askConfirm = (options: ConfirmOptions | string) =>
  useFeedbackStore.getState().askConfirm(options);
