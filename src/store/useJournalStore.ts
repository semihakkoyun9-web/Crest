import { create } from 'zustand';
import { JournalPage, JournalSettings, Notebook } from '../db/schema';
import * as db from '../db/queries';

interface JournalState {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  viewMode: 'bookshelf' | 'book'; // 'bookshelf' shows notebook covers, 'book' shows pages of selected notebook
  setViewMode: (mode: 'bookshelf' | 'book') => void;
  
  notebooks: Notebook[];
  activeNotebook: Notebook | null;
  pages: JournalPage[];
  settings: JournalSettings | null;
  isLoading: boolean;
  
  loadNotebooks: () => Promise<void>;
  selectNotebook: (notebook: Notebook) => Promise<void>;
  createNotebook: (title: string, coverColor?: Notebook['cover_color']) => Promise<Notebook>;
  updateNotebookDetails: (id: string, updates: Partial<Omit<Notebook, 'id' | 'created_at'>>) => Promise<void>;
  deleteNotebookItem: (id: string) => Promise<void>;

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
  viewMode: 'bookshelf',
  setViewMode: (viewMode) => set({ viewMode }),
  
  notebooks: [],
  activeNotebook: null,
  pages: [],
  settings: null,
  isLoading: false,

  loadNotebooks: async () => {
    set({ isLoading: true });
    try {
      let nbs = await db.getNotebooks();
      const settings = await db.getJournalSettings();

      // If no notebooks exist, create a default one
      if (nbs.length === 0) {
        const defaultNb = await db.addNotebook('Klasik Günlük', 'espresso');
        nbs = [defaultNb];
        
        // Migrate existing orphan pages to this default notebook
        const orphanPages = await db.getJournalPages();
        for (const p of orphanPages) {
          if (!p.notebook_id) {
            p.notebook_id = defaultNb.id;
            await db.updateJournalPage(p.id, p.content);
          }
        }
      }

      set({ notebooks: nbs, settings });
      
      // Auto-select first if none selected
      const currentActive = get().activeNotebook;
      if (!currentActive || !nbs.some(n => n.id === currentActive.id)) {
        set({ activeNotebook: nbs[0] });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  selectNotebook: async (notebook) => {
    set({ activeNotebook: notebook, isLoading: true, viewMode: 'book' });
    try {
      const pages = await db.getJournalPages(notebook.id);
      const settings = await db.getJournalSettings();

      if (pages.length === 0) {
        const firstPage = await db.addJournalPage('', 0, notebook.id);
        set({ pages: [firstPage], settings });
      } else {
        set({ pages, settings });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  createNotebook: async (title, coverColor = 'espresso') => {
    const newNb = await db.addNotebook(title.trim() || 'Yeni Defter', coverColor);
    const firstPage = await db.addJournalPage('', 0, newNb.id);
    const { notebooks } = get();
    const updated = [...notebooks, newNb];
    set({ notebooks: updated, activeNotebook: newNb, pages: [firstPage], viewMode: 'book' });
    return newNb;
  },

  updateNotebookDetails: async (id, updates) => {
    const updatedNb = await db.updateNotebook(id, updates);
    if (updatedNb) {
      set((state) => ({
        notebooks: state.notebooks.map(n => n.id === id ? updatedNb : n),
        activeNotebook: state.activeNotebook?.id === id ? updatedNb : state.activeNotebook
      }));
    }
  },

  deleteNotebookItem: async (id) => {
    await db.deleteNotebook(id);
    const { notebooks } = get();
    const remaining = notebooks.filter(n => n.id !== id);

    if (remaining.length === 0) {
      const defaultNb = await db.addNotebook('Klasik Günlük', 'espresso');
      const firstPage = await db.addJournalPage('', 0, defaultNb.id);
      set({ notebooks: [defaultNb], activeNotebook: defaultNb, pages: [firstPage], viewMode: 'bookshelf' });
    } else {
      set({ notebooks: remaining, activeNotebook: remaining[0], viewMode: 'bookshelf' });
    }
  },

  loadJournal: async () => {
    await get().loadNotebooks();
    const active = get().activeNotebook;
    if (active) {
      const pages = await db.getJournalPages(active.id);
      if (pages.length === 0) {
        const firstPage = await db.addJournalPage('', 0, active.id);
        set({ pages: [firstPage] });
      } else {
        set({ pages });
      }
    }
  },

  addPage: async () => {
    const { pages, activeNotebook } = get();
    const newPage = await db.addJournalPage('', pages.length, activeNotebook?.id);
    set({ pages: [...pages, newPage] });
  },

  updatePageContent: async (id, content) => {
    set((state) => ({
      pages: state.pages.map(p => p.id === id ? { ...p, content } : p)
    }));
    await db.updateJournalPage(id, content);
  },

  deletePage: async (id) => {
    const { pages, activeNotebook } = get();
    await db.deleteJournalPage(id);
    
    // reorder remaining pages
    const remaining = pages.filter(p => p.id !== id);
    const updated = remaining.map((p, index) => ({ ...p, order_index: index }));
    await db.updateJournalPagesOrder(updated);
    
    if (updated.length === 0) {
      const firstPage = await db.addJournalPage('', 0, activeNotebook?.id);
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
    const { activeNotebook } = get();
    if (activeNotebook) {
      await db.clearJournal(activeNotebook.id);
      const firstPage = await db.addJournalPage('', 0, activeNotebook.id);
      set({ pages: [firstPage] });
    }
  }
}));
