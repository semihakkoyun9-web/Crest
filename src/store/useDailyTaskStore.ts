import { create } from 'zustand';
import { DailyTask, DailyTaskLog } from '../db/schema';
import * as db from '../db/queries';
import { scheduleLocalNotification } from '../utils/notifications';

interface DailyTaskState {
  tasks: DailyTask[];
  logs: DailyTaskLog[];
  selectedDate: string; // "YYYY-MM-DD"
  isLoading: boolean;
  
  loadTasks: () => Promise<void>;
  loadLogsForDate: (date: string) => Promise<void>;
  loadAllLogs: () => Promise<void>;
  setSelectedDate: (date: string) => void;
  createTask: (task: Omit<DailyTask, 'id' | 'created_at'>) => Promise<DailyTask>;
  updateTask: (id: string, updates: Partial<Omit<DailyTask, 'id' | 'created_at'>>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTask: (taskId: string, date?: string) => Promise<void>;
  isTaskScheduledForDate: (task: DailyTask, dateStr: string) => boolean;
  isTaskCompletedOnDate: (taskId: string, dateStr: string) => boolean;
  getCompletionStatsForDate: (dateStr: string) => { total: number; completed: number; percentage: number };
}

export const getTodayString = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseDateString = (dateStr: string): Date => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
};

export const useDailyTaskStore = create<DailyTaskState>((set, get) => ({
  tasks: [],
  logs: [],
  selectedDate: getTodayString(),
  isLoading: false,

  loadTasks: async () => {
    set({ isLoading: true });
    try {
      const tasks = await db.getDailyTasks();
      const logs = await db.getDailyTaskLogs();
      set({ tasks, logs, isLoading: false });
    } catch (err) {
      console.error('Failed to load daily tasks:', err);
      set({ isLoading: false });
    }
  },

  loadLogsForDate: async (date: string) => {
    try {
      const dateLogs = await db.getDailyTaskLogsForDate(date);
      set((state) => {
        // Merge with existing logs
        const otherLogs = state.logs.filter(l => l.date !== date);
        return { logs: [...otherLogs, ...dateLogs] };
      });
    } catch (err) {
      console.error('Failed to load logs for date:', err);
    }
  },

  loadAllLogs: async () => {
    try {
      const logs = await db.getDailyTaskLogs();
      set({ logs });
    } catch (err) {
      console.error('Failed to load all logs:', err);
    }
  },

  setSelectedDate: (date: string) => {
    set({ selectedDate: date });
    get().loadLogsForDate(date);
  },

  createTask: async (taskData) => {
    const newTask = await db.addDailyTask(taskData);
    set((state) => ({
      tasks: [...state.tasks, newTask].sort(
        (a, b) => (a.time || '').localeCompare(b.time || '') || a.created_at.localeCompare(b.created_at)
      ),
    }));

    // If reminder enabled, schedule notification
    if (newTask.reminder_enabled && newTask.time) {
      tryScheduleNotification(newTask);
    }

    return newTask;
  },

  updateTask: async (id, updates) => {
    await db.updateDailyTask(id, updates);
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));

    const updated = get().tasks.find((t) => t.id === id);
    if (updated && updated.reminder_enabled && updated.time) {
      tryScheduleNotification(updated);
    }
  },

  deleteTask: async (id) => {
    await db.deleteDailyTask(id);
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== id),
      logs: state.logs.filter((l) => l.task_id !== id),
    }));
  },

  toggleTask: async (taskId: string, targetDate?: string) => {
    const date = targetDate || get().selectedDate;
    const result = await db.toggleDailyTaskLog(taskId, date);

    set((state) => {
      const existingIdx = state.logs.findIndex((l) => l.task_id === taskId && l.date === date);
      let updatedLogs = [...state.logs];

      if (result) {
        if (existingIdx >= 0) {
          updatedLogs[existingIdx] = result;
        } else {
          updatedLogs.push(result);
        }
      } else {
        if (existingIdx >= 0) {
          updatedLogs.splice(existingIdx, 1);
        }
      }

      return { logs: updatedLogs };
    });
  },

  isTaskScheduledForDate: (task: DailyTask, dateStr: string): boolean => {
    const date = parseDateString(dateStr);
    const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

    switch (task.recurrence) {
      case 'everyday':
        return true;
      case 'weekdays':
        return dayOfWeek >= 1 && dayOfWeek <= 5;
      case 'weekends':
        return dayOfWeek === 0 || dayOfWeek === 6;
      case 'custom':
        return Array.isArray(task.custom_days) && task.custom_days.includes(dayOfWeek);
      default:
        return true;
    }
  },

  isTaskCompletedOnDate: (taskId: string, dateStr: string): boolean => {
    const { logs } = get();
    return logs.some((l) => l.task_id === taskId && l.date === dateStr && l.completed);
  },

  getCompletionStatsForDate: (dateStr: string) => {
    const { tasks, isTaskScheduledForDate, isTaskCompletedOnDate } = get();
    const scheduled = tasks.filter((t) => isTaskScheduledForDate(t, dateStr));
    const total = scheduled.length;
    if (total === 0) return { total: 0, completed: 0, percentage: 0 };

    const completed = scheduled.filter((t) => isTaskCompletedOnDate(t.id, dateStr)).length;
    const percentage = Math.round((completed / total) * 100);

    return { total, completed, percentage };
  },
}));

/**
 * Schedules a local reminder notification if applicable for today
 */
const tryScheduleNotification = (task: DailyTask) => {
  if (!task.time) return;
  const [hours, minutes] = task.time.split(':').map(Number);
  const now = new Date();
  const targetDate = new Date();
  targetDate.setHours(hours, minutes, 0, 0);

  // If time already passed today, don't schedule for past
  if (targetDate.getTime() > now.getTime()) {
    scheduleLocalNotification(
      `🔔 Görev Vakti: ${task.title}`,
      task.description || 'Günün bu görevini tamamlama zamanı geldi!',
      targetDate
    );
  }
};

// Background reminder check every 60 seconds
if (typeof window !== 'undefined') {
  let lastCheckedMinute = -1;

  setInterval(() => {
    const now = new Date();
    const currentMinute = now.getHours() * 60 + now.getMinutes();

    if (currentMinute === lastCheckedMinute) return;
    lastCheckedMinute = currentMinute;

    const state = useDailyTaskStore.getState();
    const todayStr = getTodayString();
    const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    state.tasks.forEach((task) => {
      if (
        task.reminder_enabled &&
        task.time === currentTimeStr &&
        state.isTaskScheduledForDate(task, todayStr) &&
        !state.isTaskCompletedOnDate(task.id, todayStr)
      ) {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`🔔 Görev Vakti: ${task.title}`, {
            body: task.description || 'Günün bu görevini tamamlama zamanı geldi!',
            icon: '/favicon.ico',
          });
        }
      }
    });
  }, 30000);
}
