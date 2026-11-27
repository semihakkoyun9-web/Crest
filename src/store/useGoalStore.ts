import { create } from 'zustand';
import { Goal, GoalLog } from '../db/schema';
import * as db from '../db/queries';
import { scheduleLocalNotification } from '../utils/notifications';
import { t } from '../locales';

interface GoalState {
  goals: Goal[];
  goalLogs: Record<string, GoalLog[]>;
  completedGoalsCount: number;
  isLoading: boolean;
  loadGoals: () => Promise<void>;
  createGoal: (
    title: string,
    isTimed: boolean,
    endDate?: string,
    extra?: { priority?: Goal['priority']; category?: Goal['category'] }
  ) => Promise<Goal>;
  updateGoal: (
    id: string,
    updates: {
      title?: string;
      is_timed?: boolean;
      end_date?: string | null;
      priority?: Goal['priority'];
      category?: Goal['category'];
    }
  ) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  completeGoal: (id: string) => Promise<void>;
  reopenGoal: (id: string) => Promise<void>;
  loadLogsForGoal: (goalId: string) => Promise<void>;
  addLogToGoal: (goalId: string, content: string, imageUri?: string | null, style?: { font_family?: string, font_size?: number, is_bold?: boolean, is_italic?: boolean }) => Promise<void>;
  deleteGoalLog: (goalId: string, logId: string) => Promise<void>;
}

export const useGoalStore = create<GoalState>((set, get) => ({
  goals: [],
  goalLogs: {},
  completedGoalsCount: 0,
  isLoading: false,

  loadGoals: async () => {
    set({ isLoading: true });
    try {
      const [goals, allLogs, stats] = await Promise.all([
        db.getGoals(),
        db.getAllGoalLogs(),
        db.getStats(),
      ]);

      const groupedLogs: Record<string, GoalLog[]> = {};
      for (const log of allLogs) {
        if (!groupedLogs[log.goal_id]) groupedLogs[log.goal_id] = [];
        groupedLogs[log.goal_id].push(log);
      }
      for (const key of Object.keys(groupedLogs)) {
        groupedLogs[key].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      }

      set({ 
        goals: goals.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
        goalLogs: groupedLogs,
        completedGoalsCount: stats.completed_goals
      });
      
      // Setup reminders for active timed goals
      goals.filter(g => g.status === 'active' && g.is_timed && g.end_date).forEach(g => {
        const endDate = new Date(g.end_date!);
        if (endDate.getTime() > Date.now()) {
          scheduleLocalNotification(
            t('app.title'), 
            `Hedef zamanı yaklaşıyor: ${g.title}`, 
            new Date(endDate.getTime() - 1000 * 60 * 30) // 30 mins before
          );
        }
      });
    } finally {
      set({ isLoading: false });
    }
  },

  createGoal: async (title, isTimed, endDate, extra) => {
    const newGoal = await db.addGoal({
      title,
      is_timed: isTimed,
      end_date: endDate || null,
      status: 'active',
      priority: extra?.priority || 'medium',
      category: extra?.category || 'personal',
    });
    
    if (isTimed && endDate) {
       scheduleLocalNotification(
          t('app.title'), 
          `Hedef zamanı yaklaşıyor: ${title}`, 
          new Date(new Date(endDate).getTime() - 1000 * 60 * 30)
       );
    }
    
    set((state) => ({ goals: [newGoal, ...state.goals] }));
    return newGoal;
  },

  updateGoal: async (id, updates) => {
    await db.updateGoal(id, updates);
    set((state) => ({
      goals: state.goals.map((g) => (g.id === id ? { ...g, ...updates } : g)),
    }));
  },

  deleteGoal: async (id) => {
    const existing = get().goals.find((g) => g.id === id);
    await db.deleteGoal(id);
    let updatedCount = get().completedGoalsCount;
    if (existing?.status === 'completed') {
      const newStats = await db.decrementCompletedGoals();
      updatedCount = newStats.completed_goals;
    }
    set((state) => {
      const newLogs = { ...state.goalLogs };
      delete newLogs[id];
      return {
        goals: state.goals.filter((g) => g.id !== id),
        goalLogs: newLogs,
        completedGoalsCount: updatedCount,
      };
    });
  },

  completeGoal: async (id) => {
    await db.updateGoalStatus(id, 'completed');
    const newStats = await db.incrementCompletedGoals();
    set((state) => ({
      goals: state.goals.map((g) => (g.id === id ? { ...g, status: 'completed' } : g)),
      completedGoalsCount: newStats.completed_goals
    }));
  },

  reopenGoal: async (id) => {
    await db.updateGoalStatus(id, 'active');
    const newStats = await db.decrementCompletedGoals();
    set((state) => ({
      goals: state.goals.map((g) => (g.id === id ? { ...g, status: 'active' } : g)),
      completedGoalsCount: newStats.completed_goals
    }));
  },

  loadLogsForGoal: async (goalId) => {
    const logs = await db.getGoalLogs(goalId);
    set((state) => ({
      goalLogs: {
        ...state.goalLogs,
        [goalId]: logs.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
      },
    }));
  },

  addLogToGoal: async (goalId, content, imageUri, style) => {
    const newLog = await db.addGoalLog({
      goal_id: goalId,
      content,
      image_uri: imageUri || null,
      ...style
    });
    set((state) => ({
      goalLogs: {
        ...state.goalLogs,
        [goalId]: [...(state.goalLogs[goalId] || []), newLog],
      },
    }));
  },

  deleteGoalLog: async (goalId, logId) => {
    await db.deleteGoalLog(logId);
    set((state) => ({
      goalLogs: {
        ...state.goalLogs,
        [goalId]: (state.goalLogs[goalId] || []).filter((l) => l.id !== logId),
      },
    }));
  },
}));
