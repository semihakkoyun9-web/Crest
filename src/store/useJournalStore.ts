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
  createNotebook: (title: string, coverColor?: Notebook['cover_color'], paperType?: Notebook['paper_type']) => Promise<Notebook>;
  updateNotebookDetails: (id: string, updates: Partial<Omit<Notebook, 'id' | 'created_at'>>) => Promise<void>;
  deleteNotebookItem: (id: string) => Promise<void>;

  loadJournal: () => Promise<void>;
  addPage: () => Promise<void>;
  updatePageContent: (id: string, content: string) => Promise<void>;
  savePageImmediate: (id: string, content: string) => Promise<void>;
  deletePage: (id: string) => Promise<JournalPage[]>;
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
      // Self-heal and migrate any orphan pages, normalize notebooks & pages
      const { notebooks, defaultNotebook } = await db.healAndMigrateJournalData();
      const settings = await db.getJournalSettings();

      const currentActive = get().activeNotebook;
      const targetActive = (currentActive && notebooks.some(n => n.id === currentActive.id))
        ? notebooks.find(n => n.id === currentActive.id)!
        : defaultNotebook;

      const pages = await db.getJournalPages(targetActive.id);

      set({ 
        notebooks, 
        activeNotebook: targetActive, 
        pages, 
        settings, 
        isLoading: false 
      });
    } catch (error) {
      console.error('Failed to load notebooks:', error);
      set({ isLoading: false });
    }
  },

  selectNotebook: async (notebook) => {
    set({ isLoading: true });
    try {
      let pages = await db.getJournalPages(notebook.id);
      const settings = await db.getJournalSettings();

      if (pages.length === 0) {
        const firstPage = await db.addJournalPage('', 0, notebook.id);
        pages = [firstPage];
      }

      // Atomically update active notebook, pages, and switch viewMode together
      set({ 
        activeNotebook: notebook, 
        pages, 
        settings, 
        viewMode: 'book',
        isLoading: false 
      });
    } catch (error) {
      console.error('Failed to select notebook:', error);
      set({ isLoading: false });
    }
  },

  createNotebook: async (title, coverColor = 'espresso', paperType = 'ruled') => {
    const newNb = await db.addNotebook(title.trim() || 'Yeni Defter', coverColor, paperType);
    const firstPage = await db.addJournalPage('', 0, newNb.id);
    const { notebooks } = get();
    const updated = [...notebooks, newNb];
    set({ 
      notebooks: updated, 
      activeNotebook: newNb, 
      pages: [firstPage], 
      viewMode: 'book' 
    });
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
      set({ 
        notebooks: [defaultNb], 
        activeNotebook: defaultNb, 
        pages: [firstPage], 
        viewMode: 'bookshelf' 
      });
    } else {
      const nextActive = remaining[0];
      let nextPages = await db.getJournalPages(nextActive.id);
      if (nextPages.length === 0) {
        const firstPage = await db.addJournalPage('', 0, nextActive.id);
        nextPages = [firstPage];
      }
      set({ 
        notebooks: remaining, 
        activeNotebook: nextActive, 
        pages: nextPages, 
        viewMode: 'bookshelf' 
      });
    }
  },

  loadJournal: async () => {
    await get().loadNotebooks();
  },

  addPage: async () => {
    const { pages, activeNotebook } = get();
    if (!activeNotebook) return;
    const newPage = await db.addJournalPage('', pages.length, activeNotebook.id);
    set({ pages: [...pages, newPage] });
  },

  updatePageContent: async (id, content) => {
    set((state) => ({
      pages: state.pages.map(p => p.id === id ? { ...p, content } : p)
    }));
    await db.updateJournalPage(id, content);
  },

  savePageImmediate: async (id, content) => {
    set((state) => ({
      pages: state.pages.map(p => p.id === id ? { ...p, content } : p)
    }));
    await db.updateJournalPage(id, content);
  },

  deletePage: async (id) => {
    const { pages, activeNotebook } = get();
    if (!activeNotebook) return pages;

    await db.deleteJournalPage(id);
    
    // reorder remaining pages
    const remaining = pages.filter(p => p.id !== id);
    let updated: JournalPage[];

    if (remaining.length === 0) {
      const firstPage = await db.addJournalPage('', 0, activeNotebook.id);
      updated = [firstPage];
    } else {
      updated = remaining.map((p, index) => ({ 
        ...p, 
        notebook_id: activeNotebook.id,
        order_index: index 
      }));
      await db.updateJournalPagesOrder(updated);
    }

    set({ pages: updated });
    return updated;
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
