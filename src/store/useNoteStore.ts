import { create } from 'zustand';
import { Note } from '../db/schema';
import * as db from '../db/queries';

interface NoteState {
  notes: Note[];
  isLoading: boolean;
  loadNotes: () => Promise<void>;
  createNote: (
    content: string,
    colorTheme: string,
    font_family?: string,
    font_size?: number,
    is_bold?: boolean,
    is_italic?: boolean,
    extra?: { is_pinned?: boolean; tag?: string }
  ) => Promise<void>;
  updateNote: (id: string, updates: Partial<Omit<Note, 'id' | 'created_at'>>) => Promise<void>;
  removeNote: (id: string) => Promise<void>;
}

export const useNoteStore = create<NoteState>((set) => ({
  notes: [],
  isLoading: false,

  loadNotes: async () => {
    set({ isLoading: true });
    try {
      const notes = await db.getNotes();
      set({ notes: notes.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()) });
    } finally {
      set({ isLoading: false });
    }
  },

  createNote: async (content, colorTheme, font_family, font_size, is_bold, is_italic, extra) => {
    const newNote = await db.addNote({
      content,
      color_theme: colorTheme,
      font_family,
      font_size,
      is_bold,
      is_italic,
      is_pinned: extra?.is_pinned || false,
      tag: extra?.tag || '',
    });
    set((state) => ({ notes: [newNote, ...state.notes] }));
  },

  updateNote: async (id, updates) => {
    await db.updateNote(id, updates);
    set((state) => ({
      notes: state.notes.map(n => n.id === id ? { ...n, ...updates } : n)
    }));
  },

  removeNote: async (id) => {
    await db.deleteNote(id);
    set((state) => ({
      notes: state.notes.filter((n) => n.id !== id),
    }));
  },
}));
