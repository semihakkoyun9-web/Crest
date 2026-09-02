import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface Goal {
  id: string;
  title: string;
  is_timed: boolean;
  end_date: string | null; // ISO string
  status: 'active' | 'completed';
  created_at: string;
}

export interface GoalLog {
  id: string;
  goal_id: string;
  content: string;
  image_uri: string | null;
  font_family?: string;
  font_size?: number;
  is_bold?: boolean;
  is_italic?: boolean;
  created_at: string;
}

export interface Note {
  id: string;
  content: string;
  color_theme: string;
  font_family?: string;
  font_size?: number;
  is_bold?: boolean;
  is_italic?: boolean;
  created_at: string;
}


export interface JournalPage {
  id: string;
  order_index: number;
  content: string;
  created_at: string;
}

export interface JournalSettings {
  id: string;
  font_family: string;
  font_size: number;
  is_bold: boolean;
  is_italic: boolean;
  paper_type?: 'blank' | 'ruled' | 'grid';
}
export interface UserStats {
  id: string;
  completed_goals: number;
}

interface CrestDBSchema extends DBSchema {
  goals: {
    key: string;
    value: Goal;
  };
  goal_logs: {
    key: string;
    value: GoalLog;
    indexes: { 'by-goal': string };
  };
  notes: {
    key: string;
    value: Note;
  };
  journal_pages: {
    key: string;
    value: JournalPage;
  };
  journal_settings: {
    key: string;
    value: JournalSettings;
  };
  stats: {
    key: string;
    value: UserStats;
  };
}

let dbPromise: Promise<IDBPDatabase<CrestDBSchema>> | null = null;

export const initDB = () => {
  if (!dbPromise) {
    dbPromise = openDB<CrestDBSchema>('crest-db', 1, {
      upgrade(db) {
        db.createObjectStore('goals', { keyPath: 'id' });
        const logStore = db.createObjectStore('goal_logs', { keyPath: 'id' });
        logStore.createIndex('by-goal', 'goal_id');
        db.createObjectStore('notes', { keyPath: 'id' });
        db.createObjectStore('stats', { keyPath: 'id' });
        db.createObjectStore('journal_pages', { keyPath: 'id' });
        db.createObjectStore('journal_settings', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
};
