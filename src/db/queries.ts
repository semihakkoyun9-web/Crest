import { initDB, Goal, GoalLog, Note, Notebook, JournalPage, JournalSettings, DailyTask, DailyTaskLog } from './schema';
import { sanitizeNoteContent } from '../utils/sanitizeText';

export const generateId = () => crypto.randomUUID();

// Deleted items tombstones for distributed synchronization
export const getDeletedTombstones = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem('crest_deleted_tombstones');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const recordDeletedId = (id: string) => {
  if (!id) return;
  try {
    const tombstones = getDeletedTombstones();
    tombstones[id] = new Date().toISOString();
    // Prune tombstones older than 90 days to prevent bloat
    const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
    for (const [k, v] of Object.entries(tombstones)) {
      if (new Date(v).getTime() < cutoff) {
        delete tombstones[k];
      }
    }
    localStorage.setItem('crest_deleted_tombstones', JSON.stringify(tombstones));
  } catch (e) {
    console.error('Failed to record tombstone:', e);
  }
};

// Goals
export const getGoals = async (): Promise<Goal[]> => {
  const db = await initDB();
  return db.getAll('goals');
};

export const addGoal = async (goal: Omit<Goal, 'id' | 'created_at'>): Promise<Goal> => {
  const db = await initDB();
  const now = new Date().toISOString();
  const newGoal: Goal = {
    ...goal,
    id: generateId(),
    created_at: now,
    updated_at: now,
  };
  await db.add('goals', newGoal);
  return newGoal;
};

export const updateGoal = async (id: string, updates: Partial<Omit<Goal, 'id' | 'created_at'>>): Promise<void> => {
  const db = await initDB();
  const goal = await db.get('goals', id);
  if (goal) {
    await db.put('goals', { ...goal, ...updates, updated_at: new Date().toISOString() });
  }
};

export const updateGoalStatus = async (id: string, status: 'active' | 'completed'): Promise<void> => {
  const db = await initDB();
  const goal = await db.get('goals', id);
  if (goal) {
    goal.status = status;
    goal.updated_at = new Date().toISOString();
    await db.put('goals', goal);
  }
};

export const deleteGoal = async (id: string): Promise<void> => {
  const db = await initDB();
  recordDeletedId(id);
  await db.delete('goals', id);
  const logs = await db.getAllFromIndex('goal_logs', 'by-goal', id);
  const tx = db.transaction('goal_logs', 'readwrite');
  for (const log of logs) {
    recordDeletedId(log.id);
    await tx.store.delete(log.id);
  }
  await tx.done;
};

// Goal Logs
export const getGoalLogs = async (goalId: string): Promise<GoalLog[]> => {
  const db = await initDB();
  return db.getAllFromIndex('goal_logs', 'by-goal', goalId);
};

export const addGoalLog = async (log: Omit<GoalLog, 'id' | 'created_at'>): Promise<GoalLog> => {
  const db = await initDB();
  const now = new Date().toISOString();
  const newLog: GoalLog = {
    ...log,
    id: generateId(),
    created_at: now,
    updated_at: now,
  };
  await db.add('goal_logs', newLog);
  return newLog;
};

export const deleteGoalLog = async (id: string): Promise<void> => {
  const db = await initDB();
  recordDeletedId(id);
  await db.delete('goal_logs', id);
};

// Notes
export const getNotes = async (): Promise<Note[]> => {
  const db = await initDB();
  const notes = await db.getAll('notes');
  // Auto-clean any pre-existing notes that have foreign styles or background boxes
  for (const n of notes) {
    const cleaned = sanitizeNoteContent(n.content);
    if (cleaned !== n.content) {
      n.content = cleaned;
      n.updated_at = new Date().toISOString();
      await db.put('notes', n);
    }
  }
  return notes;
};

export const addNote = async (note: Omit<Note, 'id' | 'created_at'>): Promise<Note> => {
  const db = await initDB();
  const now = new Date().toISOString();
  const newNote: Note = {
    ...note,
    content: sanitizeNoteContent(note.content),
    id: generateId(),
    created_at: now,
    updated_at: now,
  };
  await db.add('notes', newNote);
  return newNote;
};

export const updateNote = async (id: string, updates: Partial<Omit<Note, 'id' | 'created_at'>>): Promise<void> => {
  const db = await initDB();
  const note = await db.get('notes', id);
  if (note) {
    if (updates.content) {
      updates.content = sanitizeNoteContent(updates.content);
    }
    await db.put('notes', { ...note, ...updates, updated_at: new Date().toISOString() });
  }
};

export const deleteNote = async (id: string): Promise<void> => {
  const db = await initDB();
  recordDeletedId(id);
  await db.delete('notes', id);
};

// Stats
export const getStats = async () => {
  const db = await initDB();
  let stats = await db.get('stats', 'main');
  if (!stats) {
    stats = { id: 'main', completed_goals: 0 };
    await db.put('stats', stats);
  }
  return stats;
};

export const incrementCompletedGoals = async () => {
  const db = await initDB();
  const stats = await getStats();
  stats.completed_goals += 1;
  await db.put('stats', stats);
  return stats;
};

// Notebooks
export const getNotebooks = async (): Promise<Notebook[]> => {
  const db = await initDB();
  const notebooks = await db.getAll('notebooks');
  return notebooks.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
};

export const addNotebook = async (title: string, coverColor: Notebook['cover_color'] = 'espresso'): Promise<Notebook> => {
  const db = await initDB();
  const newNotebook: Notebook = {
    id: generateId(),
    title,
    cover_color: coverColor,
    created_at: new Date().toISOString(),
  };
  await db.add('notebooks', newNotebook);
  return newNotebook;
};

export const updateNotebook = async (id: string, updates: Partial<Omit<Notebook, 'id' | 'created_at'>>): Promise<Notebook | null> => {
  const db = await initDB();
  const notebook = await db.get('notebooks', id);
  if (notebook) {
    const updated = { ...notebook, ...updates, updated_at: new Date().toISOString() };
    await db.put('notebooks', updated);
    return updated;
  }
  return null;
};

export const deleteNotebook = async (id: string): Promise<void> => {
  const db = await initDB();
  recordDeletedId(id);
  await db.delete('notebooks', id);
  // Delete all pages for this notebook
  const allPages = await db.getAll('journal_pages');
  const notebookPages = allPages.filter(p => p.notebook_id === id);
  const tx = db.transaction('journal_pages', 'readwrite');
  for (const p of notebookPages) {
    recordDeletedId(p.id);
    await tx.store.delete(p.id);
  }
  await tx.done;
};

// Self-healing database migration for notebooks & journal pages
export const healAndMigrateJournalData = async (): Promise<{ notebooks: Notebook[]; defaultNotebook: Notebook }> => {
  const db = await initDB();
  let notebooks = await db.getAll('notebooks');
  
  // 1. Ensure at least one default notebook exists
  let primaryNb: Notebook;
  if (notebooks.length === 0) {
    primaryNb = {
      id: generateId(),
      title: 'Klasik Günlük',
      cover_color: 'espresso',
      created_at: new Date().toISOString()
    };
    await db.add('notebooks', primaryNb);
    notebooks = [primaryNb];
  } else {
    primaryNb = notebooks[0];
  }

  const validNotebookIds = new Set(notebooks.map(n => n.id));
  const allPages = await db.getAll('journal_pages');

  // 2. Rescue orphan pages (pages without notebook_id or pointing to an invalid/deleted notebook)
  // Re-assign them to primaryNb and persist full object
  const pagesTx = db.transaction('journal_pages', 'readwrite');
  for (const p of allPages) {
    if (!p.notebook_id || !validNotebookIds.has(p.notebook_id)) {
      p.notebook_id = primaryNb.id;
      await pagesTx.store.put(p);
    }
  }
  await pagesTx.done;

  // 3. For every notebook, ensure sequential order_index and create page 0 if empty
  for (const nb of notebooks) {
    const nbPages = (await db.getAll('journal_pages')).filter(p => p.notebook_id === nb.id);
    if (nbPages.length === 0) {
      const firstPage: JournalPage = {
        id: generateId(),
        notebook_id: nb.id,
        order_index: 0,
        content: '',
        created_at: new Date().toISOString()
      };
      await db.add('journal_pages', firstPage);
    } else {
      nbPages.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0) || a.created_at.localeCompare(b.created_at));
      let needsReorder = false;
      nbPages.forEach((p, idx) => {
        if (p.order_index !== idx) {
          p.order_index = idx;
          needsReorder = true;
        }
      });
      if (needsReorder) {
        const reorderTx = db.transaction('journal_pages', 'readwrite');
        for (const p of nbPages) {
          await reorderTx.store.put(p);
        }
        await reorderTx.done;
      }
    }
  }

  return { notebooks, defaultNotebook: primaryNb };
};

// Journal Pages
export const getJournalPages = async (notebookId?: string): Promise<JournalPage[]> => {
  const db = await initDB();
  const pages = await db.getAll('journal_pages');
  const filtered = notebookId ? pages.filter(p => p.notebook_id === notebookId) : pages;
  return filtered.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0) || a.created_at.localeCompare(b.created_at));
};

export const addJournalPage = async (content: string, orderIndex: number, notebookId?: string): Promise<JournalPage> => {
  const db = await initDB();
  const newPage: JournalPage = {
    id: generateId(),
    notebook_id: notebookId,
    order_index: orderIndex,
    content,
    created_at: new Date().toISOString()
  };
  await db.add('journal_pages', newPage);
  return newPage;
};

export const updateJournalPage = async (
  id: string, 
  updates: string | Partial<Omit<JournalPage, 'id'>>
): Promise<void> => {
  const db = await initDB();
  const page = await db.get('journal_pages', id);
  if (page) {
    if (typeof updates === 'string') {
      page.content = updates;
    } else {
      Object.assign(page, updates);
    }
    page.updated_at = new Date().toISOString();
    await db.put('journal_pages', page);
  }
};

export const saveJournalPageImmediate = async (page: JournalPage): Promise<void> => {
  const db = await initDB();
  page.updated_at = new Date().toISOString();
  await db.put('journal_pages', page);
};

export const updateJournalPagesOrder = async (pages: JournalPage[]): Promise<void> => {
  const db = await initDB();
  const tx = db.transaction('journal_pages', 'readwrite');
  for (const p of pages) {
    await tx.store.put(p);
  }
  await tx.done;
};

export const deleteJournalPage = async (id: string): Promise<void> => {
  const db = await initDB();
  recordDeletedId(id);
  await db.delete('journal_pages', id);
};

export const clearJournal = async (notebookId?: string): Promise<void> => {
  const db = await initDB();
  if (notebookId) {
    const allPages = await db.getAll('journal_pages');
    const notebookPages = allPages.filter(p => p.notebook_id === notebookId);
    const tx = db.transaction('journal_pages', 'readwrite');
    for (const p of notebookPages) {
      await tx.store.delete(p.id);
    }
    await tx.done;
  } else {
    await db.clear('journal_pages');
  }
};

export const getJournalSettings = async (): Promise<JournalSettings> => {
  const db = await initDB();
  let settings = await db.get('journal_settings', 'main');
  if (!settings) {
    settings = {
      id: 'main',
      font_family: 'handwriting',
      font_size: 24,
      is_bold: false,
      is_italic: false,
      paper_type: 'ruled',
    };
    await db.put('journal_settings', settings);
  }
  return settings;
};

export const updateJournalSettings = async (updates: Partial<Omit<JournalSettings, 'id'>>): Promise<JournalSettings> => {
  const db = await initDB();
  let settings = await getJournalSettings();
  settings = { ...settings, ...updates };
  await db.put('journal_settings', settings);
  return settings;
};

// Daily Tasks (Rutinler & İlaç / Alışkanlık Takibi)
export const getDailyTasks = async (): Promise<DailyTask[]> => {
  const db = await initDB();
  const tasks = await db.getAll('daily_tasks');
  return tasks
    .filter(t => !t.archived)
    .sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.created_at.localeCompare(b.created_at));
};

export const addDailyTask = async (task: Omit<DailyTask, 'id' | 'created_at'>): Promise<DailyTask> => {
  const db = await initDB();
  const now = new Date().toISOString();
  const newTask: DailyTask = {
    ...task,
    id: generateId(),
    created_at: now,
    updated_at: now,
  };
  await db.add('daily_tasks', newTask);
  return newTask;
};

export const updateDailyTask = async (id: string, updates: Partial<Omit<DailyTask, 'id' | 'created_at'>>): Promise<void> => {
  const db = await initDB();
  const task = await db.get('daily_tasks', id);
  if (task) {
    await db.put('daily_tasks', { ...task, ...updates, updated_at: new Date().toISOString() });
  }
};

export const deleteDailyTask = async (id: string): Promise<void> => {
  const db = await initDB();
  recordDeletedId(id);
  await db.delete('daily_tasks', id);
  const logs = await db.getAllFromIndex('daily_task_logs', 'by-task', id);
  const tx = db.transaction('daily_task_logs', 'readwrite');
  for (const log of logs) {
    recordDeletedId(log.id);
    await tx.store.delete(log.id);
  }
  await tx.done;
};

// Daily Task Logs (Geçmiş ve Günlük Tikler)
export const getDailyTaskLogs = async (): Promise<DailyTaskLog[]> => {
  const db = await initDB();
  return db.getAll('daily_task_logs');
};

export const getDailyTaskLogsForDate = async (date: string): Promise<DailyTaskLog[]> => {
  const db = await initDB();
  return db.getAllFromIndex('daily_task_logs', 'by-date', date);
};

export const toggleDailyTaskLog = async (taskId: string, date: string): Promise<DailyTaskLog | null> => {
  const db = await initDB();
  const logs = await db.getAllFromIndex('daily_task_logs', 'by-date', date);
  const existing = logs.find(l => l.task_id === taskId);
  
  if (existing) {
    if (existing.completed) {
      await db.delete('daily_task_logs', existing.id);
      recordDeletedId(existing.id);
      return null;
    } else {
      existing.completed = true;
      existing.completed_at = new Date().toISOString();
      await db.put('daily_task_logs', existing);
      return existing;
    }
  } else {
    const newLog: DailyTaskLog = {
      id: generateId(),
      task_id: taskId,
      date,
      completed: true,
      completed_at: new Date().toISOString(),
    };
    await db.add('daily_task_logs', newLog);
    return newLog;
  }
};

// Export & Import All Data (Backup & Restore)
export interface BackupData {
  version: number;
  exported_at: string;
  goals: Goal[];
  goal_logs: GoalLog[];
  notes: Note[];
  notebooks?: Notebook[];
  journal_pages: JournalPage[];
  daily_tasks?: DailyTask[];
  daily_task_logs?: DailyTaskLog[];
  journal_settings: JournalSettings | null;
  stats: { id: string; completed_goals: number } | null;
}

export const exportAllData = async (): Promise<BackupData> => {
  const db = await initDB();
  const goals = await db.getAll('goals');
  const goal_logs = await db.getAll('goal_logs');
  const notes = await db.getAll('notes');
  const notebooks = await db.getAll('notebooks');
  const journal_pages = await db.getAll('journal_pages');
  const daily_tasks = await db.getAll('daily_tasks');
  const daily_task_logs = await db.getAll('daily_task_logs');
  const journal_settings = (await db.get('journal_settings', 'main')) || null;
  const stats = (await db.get('stats', 'main')) || null;

  return {
    version: 3,
    exported_at: new Date().toISOString(),
    goals,
    goal_logs,
    notes,
    notebooks,
    journal_pages,
    daily_tasks,
    daily_task_logs,
    journal_settings,
    stats,
  };
};

export const importAllData = async (data: BackupData): Promise<void> => {
  const db = await initDB();

  // Clear existing
  await db.clear('goals');
  await db.clear('goal_logs');
  await db.clear('notes');
  await db.clear('notebooks');
  await db.clear('journal_pages');
  await db.clear('daily_tasks');
  await db.clear('daily_task_logs');
  await db.clear('journal_settings');
  await db.clear('stats');

  // Populate goals
  if (data.goals?.length) {
    const tx = db.transaction('goals', 'readwrite');
    for (const g of data.goals) await tx.store.put(g);
    await tx.done;
  }

  // Populate goal_logs
  if (data.goal_logs?.length) {
    const tx = db.transaction('goal_logs', 'readwrite');
    for (const l of data.goal_logs) await tx.store.put(l);
    await tx.done;
  }

  // Populate notes
  if (data.notes?.length) {
    const tx = db.transaction('notes', 'readwrite');
    for (const n of data.notes) await tx.store.put(n);
    await tx.done;
  }

  // Populate notebooks
  if (data.notebooks?.length) {
    const tx = db.transaction('notebooks', 'readwrite');
    for (const nb of data.notebooks) await tx.store.put(nb);
    await tx.done;
  }

  // Populate journal_pages
  if (data.journal_pages?.length) {
    const tx = db.transaction('journal_pages', 'readwrite');
    for (const p of data.journal_pages) await tx.store.put(p);
    await tx.done;
  }

  // Populate daily_tasks
  if (data.daily_tasks?.length) {
    const tx = db.transaction('daily_tasks', 'readwrite');
    for (const t of data.daily_tasks) await tx.store.put(t);
    await tx.done;
  }

  // Populate daily_task_logs
  if (data.daily_task_logs?.length) {
    const tx = db.transaction('daily_task_logs', 'readwrite');
    for (const tl of data.daily_task_logs) await tx.store.put(tl);
    await tx.done;
  }

  // Populate journal_settings
  if (data.journal_settings) {
    await db.put('journal_settings', data.journal_settings);
  }

  // Populate stats
  if (data.stats) {
    await db.put('stats', data.stats);
  }

  // Guarantee data integrity and heal any unlinked pages from legacy backups
  await healAndMigrateJournalData();
};
