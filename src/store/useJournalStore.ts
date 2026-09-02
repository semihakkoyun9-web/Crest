import { create } from 'zustand';
import { JournalPage, JournalSettings } from '../db/schema';
import * as db from '../db/queries';

interface JournalState {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  pages: JournalPage[];
  settings: JournalSettings | null;
  isLoading: boolean;
  loadJournal: () => Promise<void>;
  addPage: () => Promise<void>;
  updatePageContent: (id: string, content: string) => Promise<void>;
  deletePage: (id: string) => Promise<void>;
  updateSettings: (updates: Partial<Omit<JournalSettings, 'id'>>) => Promise<void>;
  resetJournal: () => Promise<void>;
}

export const useJournalStore = create<JournalState>((set, get) => ({
  isOpen: false,
  setIsOpen: (isOpen) => set({ isOpen }),
  pages: [],
  settings: null,
  isLoading: false,

  loadJournal: async () => {
    set({ isLoading: true });
    try {
      const pages = await db.getJournalPages();
      const settings = await db.getJournalSettings();
      
      // Ensure at least one page exists
      if (pages.length === 0) {
        const firstPage = await db.addJournalPage('', 0);
        set({ pages: [firstPage], settings });
      } else {
        set({ pages, settings });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  addPage: async () => {
    const { pages } = get();
    const newPage = await db.addJournalPage('', pages.length);
    set({ pages: [...pages, newPage] });
  },

  updatePageContent: async (id, content) => {
    set((state) => ({
      pages: state.pages.map(p => p.id === id ? { ...p, content } : p)
    }));
    await db.updateJournalPage(id, content);
  },

  deletePage: async (id) => {
    const { pages } = get();
    await db.deleteJournalPage(id);
    
    // reorder remaining pages
    const remaining = pages.filter(p => p.id !== id);
    const updated = remaining.map((p, index) => ({ ...p, order_index: index }));
    await db.updateJournalPagesOrder(updated);
    
    if (updated.length === 0) {
      const firstPage = await db.addJournalPage('', 0);
      set({ pages: [firstPage] });
    } else {
      set({ pages: updated });
    }
  },

  updateSettings: async (updates) => {
    const newSettings = await db.updateJournalSettings(updates);
    set({ settings: newSettings });
  },

  resetJournal: async () => {
    await db.clearJournal();
    const firstPage = await db.addJournalPage('', 0);
    set({ pages: [firstPage] });
  }
}));
