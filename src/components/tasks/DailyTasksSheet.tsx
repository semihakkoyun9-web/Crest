import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckSquare, 
  Square, 
  Plus, 
  Calendar as CalendarIcon, 
  Clock, 
  Bell, 
  BellOff, 
  Trash2, 
  Edit3, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Award, 
  Flame, 
  Check, 
  Filter,
  Sparkles,
  Pill,
  HeartPulse,
  Briefcase,
  User,
  History
} from 'lucide-react';
import { useDailyTaskStore, getTodayString, parseDateString } from '../../store/useDailyTaskStore';
import { DailyTask } from '../../db/schema';
import { Haptics } from '../../utils/haptics';
import { Button } from '../ui/Button';
import { BottomSheet } from '../ui/BottomSheet';
import { t, getLocale } from '../../locales';
import { askConfirm } from '../../store/useFeedbackStore';
import confetti from 'canvas-confetti';

interface DailyTasksSheetProps {
  onClose: () => void;
  newTaskTrigger?: number;
}

const CATEGORY_CONFIG: Record<DailyTask['category'], { labelKey: string; icon: any; color: string; bg: string; border: string }> = {
  health: { labelKey: 'tasks.catHealth', icon: Pill, color: '#f43f5e', bg: 'bg-rose-950/40', border: 'border-rose-700/50' },
  habit: { labelKey: 'tasks.catHabit', icon: HeartPulse, color: '#10b981', bg: 'bg-emerald-950/40', border: 'border-emerald-700/50' },
  routine: { labelKey: 'tasks.catRoutine', icon: Sparkles, color: '#f59e0b', bg: 'bg-amber-950/40', border: 'border-amber-700/50' },
  work: { labelKey: 'tasks.catWork', icon: Briefcase, color: '#3b82f6', bg: 'bg-blue-950/40', border: 'border-blue-700/50' },
  personal: { labelKey: 'tasks.catPersonal', icon: User, color: '#a855f7', bg: 'bg-purple-950/40', border: 'border-purple-700/50' },
};

const getCleanCategoryLabel = (labelKey: string): string => {
  return t(labelKey).replace(/^[\p{Emoji}\p{Extended_Pictographic}\uFE0F\s]+/u, '').trim();
};

const getDayNames = (): string[] => {
  const days = t('tasks.dayShort') as unknown as string[];
  return Array.isArray(days) ? days : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
};

const getDateLocaleString = (): string => {
  const loc = getLocale();
  const map: Record<string, string> = {
    tr: 'tr-TR',
    en: 'en-US',
    de: 'de-DE',
    fr: 'fr-FR',
    es: 'es-ES',
    it: 'it-IT',
    pt: 'pt-PT',
    ru: 'ru-RU',
    ja: 'ja-JP',
    zh: 'zh-CN',
    ar: 'ar-SA',
  };
  return map[loc] || 'en-US';
};

export const DailyTasksSheet: React.FC<DailyTasksSheetProps> = ({ onClose, newTaskTrigger }) => {
  const { 
    tasks, 
    logs, 
    selectedDate, 
    setSelectedDate, 
    loadTasks, 
    createTask, 
    updateTask, 
    deleteTask, 
    toggleTask, 
    isTaskScheduledForDate, 
    isTaskCompletedOnDate, 
    getCompletionStatsForDate 
  } = useDailyTaskStore();

  const [viewTab, setViewTab] = useState<'today' | 'history'>('today');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Task Modal Form State
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategory, setFormCategory] = useState<DailyTask['category']>('health');
  const [formTime, setFormTime] = useState('09:00');
  const [formReminder, setFormReminder] = useState(true);
  const [formRecurrence, setFormRecurrence] = useState<DailyTask['recurrence']>('everyday');
  const [formCustomDays, setFormCustomDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [formPriority, setFormPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [formDuration, setFormDuration] = useState<number | undefined>(undefined);

  const prevNewTaskTriggerRef = useRef(newTaskTrigger);

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    if (newTaskTrigger && newTaskTrigger !== prevNewTaskTriggerRef.current) {
      prevNewTaskTriggerRef.current = newTaskTrigger;
      handleOpenNewTask();
    }
  }, [newTaskTrigger]);

  const todayStr = useMemo(() => getTodayString(), []);
  const isViewingToday = selectedDate === todayStr;

  // Generate 7-day strip centered on selectedDate or today
  const calendarDays = useMemo(() => {
    const centerDate = parseDateString(selectedDate);
    const days: { dateStr: string; dayNum: number; dayName: string; isToday: boolean; isSelected: boolean }[] = [];

    for (let offset = -3; offset <= 3; offset++) {
      const d = new Date(centerDate);
      d.setDate(centerDate.getDate() + offset);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const dateNum = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${dateNum}`;

      days.push({
        dateStr,
        dayNum: d.getDate(),
        dayName: getDayNames()[d.getDay()],
        isToday: dateStr === todayStr,
        isSelected: dateStr === selectedDate
      });
    }
    return days;
  }, [selectedDate, todayStr]);

  // Tasks scheduled for the selected date
  const scheduledTasks = useMemo(() => {
    return tasks.filter((task) => {
      const isScheduled = isTaskScheduledForDate(task, selectedDate);
      const matchesCategory = selectedCategory === 'all' || task.category === selectedCategory;
      return isScheduled && matchesCategory;
    });
  }, [tasks, selectedDate, selectedCategory, isTaskScheduledForDate]);

  const stats = useMemo(() => {
    return getCompletionStatsForDate(selectedDate);
  }, [selectedDate, tasks, logs, getCompletionStatsForDate]);

  // Open modal for new task
  const handleOpenNewTask = () => {
    Haptics.impactAsync('medium');
    setEditingTaskId(null);
    setFormTitle('');
    setFormDescription('');
    setFormCategory('health');
    setFormTime('09:00');
    setFormReminder(true);
    setFormRecurrence('everyday');
    setFormCustomDays([1, 2, 3, 4, 5]);
    setFormPriority('medium');
    setFormDuration(undefined);
    setIsTaskModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditTask = (task: DailyTask) => {
    Haptics.impactAsync('medium');
    setEditingTaskId(task.id);
    setFormTitle(task.title);
    setFormDescription(task.description || '');
    setFormCategory(task.category);
    setFormTime(task.time || '09:00');
    setFormReminder(task.reminder_enabled);
    setFormRecurrence(task.recurrence);
    setFormCustomDays(task.custom_days || [1, 2, 3, 4, 5]);
    setFormPriority(task.priority || 'medium');
    setFormDuration(task.duration_minutes);
    setIsTaskModalOpen(true);
  };

  const handleSaveTaskForm = async () => {
    if (!formTitle.trim()) return;
    Haptics.notificationAsync('success');

    if (editingTaskId) {
      await updateTask(editingTaskId, {
        title: formTitle.trim(),
        description: formDescription.trim(),
        category: formCategory,
        priority: formPriority,
        duration_minutes: formDuration,
        time: formTime,
        reminder_enabled: formReminder,
        recurrence: formRecurrence,
        custom_days: formRecurrence === 'custom' ? formCustomDays : undefined,
      });
    } else {
      await createTask({
        title: formTitle.trim(),
        description: formDescription.trim(),
        category: formCategory,
        priority: formPriority,
        duration_minutes: formDuration,
        time: formTime,
        reminder_enabled: formReminder,
        recurrence: formRecurrence,
        custom_days: formRecurrence === 'custom' ? formCustomDays : undefined,
      });
    }

    setIsTaskModalOpen(false);
  };

  const handleDeleteTask = async (id: string) => {
    const ok = await askConfirm({
      title: t('tasks.deleteTask'),
      message: t('tasks.deleteConfirm'),
      confirmLabel: t('app.delete'),
      danger: true,
    });
    if (ok) {
      Haptics.impactAsync('heavy');
      await deleteTask(id);
    }
  };

  const handleToggleTask = async (taskId: string) => {
    Haptics.impactAsync('light');
    const wasCompleted = isTaskCompletedOnDate(taskId, selectedDate);
    await toggleTask(taskId, selectedDate);

    // If finishing last task, celebrate with confetti!
    if (!wasCompleted && stats.total > 0 && stats.completed + 1 === stats.total) {
      Haptics.notificationAsync('success');
      confetti({
        particleCount: 120,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#8C3123', '#F9F6F0', '#D4C5B3', '#FFD700', '#10b981']
      });
    }
  };

  const shiftDay = (days: number) => {
    Haptics.impactAsync('light');
    const current = parseDateString(selectedDate);
    current.setDate(current.getDate() + days);
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, '0');
    const dateNum = String(current.getDate()).padStart(2, '0');
    setSelectedDate(`${year}-${month}-${dateNum}`);
  };

  const toggleCustomDay = (dayIndex: number) => {
    if (formCustomDays.includes(dayIndex)) {
      if (formCustomDays.length > 1) {
        setFormCustomDays(formCustomDays.filter(d => d !== dayIndex));
      }
    } else {
      setFormCustomDays([...formCustomDays, dayIndex].sort());
    }
  };

  // Calculate past 14 days summary for history
  const historyList = useMemo(() => {
    const list: { dateStr: string; label: string; stats: { total: number; completed: number; percentage: number } }[] = [];
    const base = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const dateNum = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${dateNum}`;
      
      const dayStats = getCompletionStatsForDate(dateStr);
      const dayNames = getDayNames();
      let label = `${dateNum} ${d.toLocaleDateString(getDateLocaleString(), { month: 'short' })} (${dayNames[d.getDay()]})`;
      if (i === 0) label = t('tasks.today');
      if (i === 1) label = t('tasks.yesterday');

      list.push({ dateStr, label, stats: dayStats });
    }
    return list;
  }, [logs, tasks, getCompletionStatsForDate]);

  return (
    <div className="flex flex-col h-full text-[#2C1E16] overflow-hidden">
      {/* Unified Pill Tabs: Today vs History (matches Goals filter pills) */}
      <div className="flex gap-2 mb-3 shrink-0">
        <button
          type="button"
          onClick={() => { Haptics.impactAsync('light'); setViewTab('today'); }}
          className={`flex-1 py-2 px-4 rounded-xl font-crest text-xs font-bold whitespace-nowrap transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
            viewTab === 'today'
              ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-md ring-1 ring-[#b88a44]/50'
              : 'bg-[#E2CEAB] text-[#3B2818] border-[#8B5A2B]/50 hover:bg-[#FAF4E6] shadow-sm'
          }`}
        >
          <CheckSquare size={14} />
          <span>{t('tasks.today')}</span>
        </button>
        <button
          type="button"
          onClick={() => { Haptics.impactAsync('light'); setViewTab('history'); }}
          className={`flex-1 py-2 px-4 rounded-xl font-crest text-xs font-bold whitespace-nowrap transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
            viewTab === 'history'
              ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-md ring-1 ring-[#b88a44]/50'
              : 'bg-[#E2CEAB] text-[#3B2818] border-[#8B5A2B]/50 hover:bg-[#FAF4E6] shadow-sm'
          }`}
        >
          <History size={14} />
          <span>{t('tasks.history')}</span>
        </button>
      </div>

      {/* VIEW 1: TODAY / DATE VIEW */}
      {viewTab === 'today' && (
        <div className="flex-1 overflow-y-auto no-scrollbar pb-24 space-y-3">
          
          {/* Unified Aged-Parchment Calendar + Progress Hero Card */}
          <div className="bg-gradient-to-br from-[#FAF3E3] via-[#F2E5CA] to-[#E8D5B2] p-3.5 rounded-2xl border border-[#8B5A2B]/45 shadow-[0_4px_12px_rgba(44,30,22,0.12),inset_0_1px_0_rgba(255,255,255,0.5)] space-y-3">
            {/* Month / Date Row */}
            <div className="flex items-center justify-between px-0.5 text-xs">
              <button 
                type="button" 
                onClick={() => shiftDay(-1)}
                className="w-7 h-7 rounded-lg bg-[#3B2818]/10 hover:bg-[#3B2818]/20 text-[#3B2818] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              
              <div className="flex items-center gap-2">
                <span className="font-crest font-bold text-xs sm:text-sm text-[#2C1E16] uppercase tracking-wider">
                  {parseDateString(selectedDate).toLocaleDateString(getDateLocaleString(), { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                {!isViewingToday && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayStr)}
                    className="px-2 py-0.5 rounded-full text-[10px] bg-[#8C3123] text-[#f4d093] font-bold border border-[#b88a44]/40 active:scale-95 cursor-pointer"
                  >
                    {t('tasks.backToToday')}
                  </button>
                )}
              </div>

              <button 
                type="button" 
                onClick={() => shiftDay(1)}
                className="w-7 h-7 rounded-lg bg-[#3B2818]/10 hover:bg-[#3B2818]/20 text-[#3B2818] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* 7-Day Horizontal Chips */}
            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((day) => {
                const dayStats = getCompletionStatsForDate(day.dateStr);
                const isFullyDone = dayStats.total > 0 && dayStats.completed === dayStats.total;

                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() => {
                      Haptics.impactAsync('light');
                      setSelectedDate(day.dateStr);
                    }}
                    className={`py-2 px-0.5 rounded-xl flex flex-col items-center gap-0.5 transition-all text-center border relative cursor-pointer ${
                      day.isSelected
                        ? 'bg-gradient-to-b from-[#4a2d18] to-[#281509] text-[#f4d093] border-[#b88a44]/70 shadow-md scale-[1.03]'
                        : day.isToday
                          ? 'bg-[#E6D4B2] text-[#2C1E16] border-[#8C3123]/45 hover:bg-[#FAF3E3]'
                          : 'bg-[#FAF4E6]/65 text-[#3B2818] border-[#8B5A2B]/25 hover:bg-[#FAF4E6]'
                    }`}
                  >
                    <span className={`text-[9px] font-crest font-bold uppercase ${day.isSelected ? 'text-[#f4d093]/80' : 'text-[#7A5C43]'}`}>
                      {day.dayName}
                    </span>
                    <span className={`text-sm font-bold leading-tight ${day.isSelected ? 'text-[#FFF3D6]' : 'text-[#2C1E16]'}`}>
                      {day.dayNum}
                    </span>
                    
                    {/* Completion status dot */}
                    <div className="h-1.5 w-1.5 rounded-full mt-0.5">
                      {isFullyDone ? (
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_5px_#10b981]" />
                      ) : dayStats.completed > 0 ? (
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_5px_#f59e0b]" />
                      ) : (
                        <div className="w-1.5 h-1.5 rounded-full bg-transparent" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Integrated Compact Progress Bar */}
            <div className="pt-2.5 border-t border-[#8B5A2B]/20 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-crest font-bold text-[#3B2818]">
                <div className="flex items-center gap-1.5">
                  <Award size={14} className="text-[#8C3123]" />
                  <span className="uppercase tracking-wider">
                    {stats.total > 0 
                      ? `${stats.completed}/${stats.total} ${t('tasks.tasksCompletedSuffix')}` 
                      : t('tasks.noScheduledTasks')}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-[#8C3123]">{stats.percentage}%</span>
              </div>

              <div className="w-full h-2.5 bg-[#3B2818]/15 rounded-full overflow-hidden p-0.5 border border-[#8B5A2B]/25">
                <motion.div 
                  className="h-full bg-gradient-to-r from-[#8C3123] via-[#b88a44] to-[#10b981] rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.percentage}%` }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
              </div>

              {stats.total > 0 && stats.completed === stats.total && (
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-800 font-bold font-crest pt-0.5">
                  <Sparkles size={13} className="text-emerald-600 animate-pulse" />
                  <span>{t('tasks.allCompleted')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Category Filter Pills (Only shown when there are tasks scheduled for this day) */}
          {stats.total > 0 && (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-crest font-bold whitespace-nowrap transition-all border cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-sm'
                    : 'bg-[#E2CEAB]/85 text-[#3B2818] border-[#8B5A2B]/35 hover:bg-[#FAF4E6]'
                }`}
              >
                {t('tasks.allFilter')} ({stats.total})
              </button>
              {(Object.keys(CATEGORY_CONFIG) as Array<DailyTask['category']>).map((catKey) => {
                const cat = CATEGORY_CONFIG[catKey];
                const count = tasks.filter(t => t.category === catKey && isTaskScheduledForDate(t, selectedDate)).length;
                if (count === 0 && selectedCategory !== catKey) return null;
                
                const isSelected = selectedCategory === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setSelectedCategory(catKey)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-crest font-bold whitespace-nowrap transition-all border flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-sm'
                        : 'bg-[#E2CEAB]/85 text-[#3B2818] border-[#8B5A2B]/35 hover:bg-[#FAF4E6]'
                    }`}
                  >
                    <cat.icon size={12} style={{ color: cat.color }} />
                    <span>{getCleanCategoryLabel(cat.labelKey)}</span>
                    <span className="opacity-70 text-[10px]">({count})</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Task Items List */}
          <div className="space-y-2.5">
            {scheduledTasks.length === 0 ? (
              <div className="text-center py-12 px-5 bg-[#FAF4E6]/45 rounded-2xl border-2 border-dashed border-[#8B5A2B]/35 mt-1 space-y-2 flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-[#3B2818]/10 border border-[#8B5A2B]/30 flex items-center justify-center text-[#8B5A2B]">
                  <CheckSquare size={24} />
                </div>
                <h4 className="font-crest font-bold text-sm sm:text-base text-[#4A2D18]">{t('tasks.noTasksToday')}</h4>
                <p className="text-xs text-[#7A5C43] max-w-xs mx-auto">{t('tasks.noTasksSub')}</p>
              </div>
            ) : (
              scheduledTasks.map((task) => {
                const isCompleted = isTaskCompletedOnDate(task.id, selectedDate);
                const cat = CATEGORY_CONFIG[task.category] || CATEGORY_CONFIG.health;

                return (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 shadow-[0_4px_12px_rgba(44,30,22,0.1),inset_0_1px_0_rgba(255,255,255,0.45)] relative overflow-hidden group ${
                      isCompleted 
                        ? 'bg-gradient-to-br from-[#EFE6D4] to-[#E2D4B8] border-[#8B5A2B]/30 opacity-75' 
                        : 'bg-gradient-to-br from-[#FAF3E3] via-[#F2E5CA] to-[#E8D5B2] border-[#8B5A2B]/45 hover:border-[#8C3123]/60'
                    }`}
                  >
                    {/* Satisfying Brass Checkbox Button */}
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all active:scale-90 shadow-sm ${
                        isCompleted
                          ? 'bg-[#10b981] border-[#059669] text-white'
                          : 'border-[#8B5A2B] bg-[#EFEBE1] hover:border-[#8C3123]'
                      }`}
                    >
                      {isCompleted && <Check size={18} strokeWidth={3} />}
                    </button>

                    {/* Task Content */}
                    <div className="flex-1 min-w-0" onClick={() => handleToggleTask(task.id)}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className={`font-crest font-bold text-sm text-[#2C1E16] leading-tight select-none ${
                          isCompleted ? 'line-through text-[#7A5C43]' : ''
                        }`}>
                          {task.title}
                        </h4>

                        {/* Category Chip */}
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${cat.bg} ${cat.border} text-[#f4d093]`}>
                          <cat.icon size={11} style={{ color: cat.color }} />
                          <span>{getCleanCategoryLabel(cat.labelKey)}</span>
                        </span>

                        {task.priority === 'high' && !isCompleted && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-700/15 text-red-800 border border-red-700/30 uppercase">
                            ! {t('tasks.priorityHigh')}
                          </span>
                        )}

                        {task.duration_minutes && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#3B2818]/10 text-[#4A2D18] border border-[#8B5A2B]/25">
                            {task.duration_minutes} {t('tasks.minShort')}
                          </span>
                        )}
                      </div>

                      {task.description && (
                        <p className={`text-xs text-[#5A381E] mt-1 select-none leading-relaxed ${
                          isCompleted ? 'line-through opacity-70' : ''
                        }`}>
                          {task.description}
                        </p>
                      )}

                      {/* Footer Info: Time & Recurrence */}
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-[#7A5C43] font-medium">
                        {task.time && (
                          <span className="flex items-center gap-1 font-mono font-bold text-[#3B2818]">
                            <Clock size={12} className="text-[#8C3123]" />
                            {task.time}
                            {task.reminder_enabled && (
                              <Bell size={11} className="text-amber-600" />
                            )}
                          </span>
                        )}

                        <span className="text-[#8B5A2B]/60">•</span>

                        <span>
                          {task.recurrence === 'everyday' ? t('tasks.recEveryday') :
                           task.recurrence === 'weekdays' ? t('tasks.recWeekdays') :
                           task.recurrence === 'weekends' ? t('tasks.recWeekends') :
                           (task.custom_days?.map(d => getDayNames()[d]).join(', ') || t('tasks.recCustom'))}
                        </span>
                      </div>
                    </div>

                    {/* Actions: Edit & Delete (always visible on mobile/touch, hover-enhanced on desktop) */}
                    <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleOpenEditTask(task); }}
                        className="p-1.5 rounded-lg text-[#5A381E] hover:text-[#8C3123] hover:bg-black/5 transition-colors cursor-pointer"
                        title={t('tasks.edit')}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleDeleteTask(task.id); }}
                        className="p-1.5 rounded-lg text-[#5A381E] hover:text-rose-700 hover:bg-black/5 transition-colors cursor-pointer"
                        title={t('app.delete')}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: HISTORY & STREAK VIEW */}
      {viewTab === 'history' && (
        <div className="flex-1 overflow-y-auto no-scrollbar pb-24 space-y-3">
          <div className="p-3.5 bg-gradient-to-br from-[#FAF3E3] via-[#F2E5CA] to-[#E8D5B2] rounded-2xl border border-[#8B5A2B]/45 shadow-[0_4px_12px_rgba(44,30,22,0.12),inset_0_1px_0_rgba(255,255,255,0.5)] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#8C3123] to-[#45120a] border border-[#d4a34b]/60 flex items-center justify-center text-[#f4d093] shadow-sm shrink-0">
                <Flame size={22} className="text-amber-400" />
              </div>
              <div>
                <h3 className="font-crest font-bold text-sm text-[#2C1E16] uppercase tracking-wider">
                  {t('tasks.historyTitle')}
                </h3>
                <p className="text-xs text-[#6B4E35]">
                  {t('tasks.historySubtitle')}
                </p>
              </div>
            </div>
          </div>

          {/* Past Days Timeline */}
          <div className="space-y-2">
            {historyList.map((item) => {
              const isSelected = item.dateStr === selectedDate;
              return (
                <div
                  key={item.dateStr}
                  onClick={() => {
                    Haptics.impactAsync('light');
                    setSelectedDate(item.dateStr);
                    setViewTab('today');
                  }}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between cursor-pointer shadow-[0_2px_8px_rgba(44,30,22,0.08)] ${
                    isSelected 
                      ? 'bg-gradient-to-br from-[#EFE2C6] to-[#E2CEAB] border-[#8C3123]/60 shadow-md' 
                      : 'bg-gradient-to-br from-[#FAF3E3] via-[#F2E5CA] to-[#E8D5B2] border-[#8B5A2B]/35 hover:border-[#8B5A2B]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#1b0d06]/20 flex items-center justify-center font-crest font-bold text-xs text-[#8C3123]">
                      <CalendarIcon size={16} />
                    </div>
                    <div>
                      <h4 className="font-crest font-bold text-xs md:text-sm text-[#2C1E16]">
                        {item.label}
                      </h4>
                      <p className="text-[11px] text-[#7A5C43]">
                        {item.stats.total > 0 
                          ? `${item.stats.completed}/${item.stats.total} ${t('tasks.tasksDoneSmall')}` 
                          : t('tasks.noPlannedSmall')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {item.stats.total > 0 && (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                        item.stats.completed === item.stats.total 
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}>
                        %{item.stats.percentage}
                      </span>
                    )}
                    <ChevronRight size={16} className="text-[#8B5A2B]/60" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CREATE / EDIT TASK BOTTOM SHEET (Unified across all modals) */}
      <BottomSheet
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        title={editingTaskId ? t('tasks.editTask') : t('tasks.newTask')}
      >
        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-1">
              {t('tasks.taskTitle')} *
            </label>
            <input
              type="text"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder={t('tasks.taskTitlePlaceholder')}
              className="w-full bg-[#EFEBE1] text-[#2C1E16] p-3.5 rounded-xl border-2 border-[#8B5A2B]/40 focus:border-[#8C3123] focus:outline-none text-sm font-medium shadow-inner"
            />
          </div>

          {/* Category Pills */}
          <div>
            <label className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-1.5">
              {t('tasks.category')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(CATEGORY_CONFIG) as Array<DailyTask['category']>).map((catKey) => {
                const cat = CATEGORY_CONFIG[catKey];
                const isSelected = formCategory === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => { Haptics.impactAsync('light'); setFormCategory(catKey); }}
                    className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all text-xs font-bold text-left cursor-pointer ${
                      isSelected
                        ? 'bg-[#5a3518] text-[#f4d093] border-[#b88a44] shadow'
                        : 'bg-[#FAF4E6] text-[#3B2818] border-[#8B5A2B]/40 hover:bg-[#EFEBE1]'
                    }`}
                  >
                    <cat.icon size={15} style={{ color: cat.color }} />
                    <span className="truncate">{getCleanCategoryLabel(cat.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recurrence Selection */}
          <div>
            <label className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-1.5">
              {t('tasks.recurrence')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { key: 'everyday', label: t('tasks.recEveryday') },
                { key: 'weekdays', label: t('tasks.recWeekdays') },
                { key: 'weekends', label: t('tasks.recWeekends') },
                { key: 'custom', label: t('tasks.recCustom') }
              ].map((rec) => {
                const isSelected = formRecurrence === rec.key;
                return (
                  <button
                    key={rec.key}
                    type="button"
                    onClick={() => { Haptics.impactAsync('light'); setFormRecurrence(rec.key as any); }}
                    className={`py-2 px-1.5 rounded-xl text-xs font-crest font-bold text-center border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#8C3123] text-[#f4d093] border-[#b88a44] shadow'
                        : 'bg-[#FAF4E6] text-[#3B2818] border-[#8B5A2B]/40'
                    }`}
                  >
                    {rec.label}
                  </button>
                );
              })}
            </div>

            {/* Custom Days Chips */}
            {formRecurrence === 'custom' && (
              <div className="flex gap-1 justify-between pt-2">
                {getDayNames().map((name, idx) => {
                  const isSelected = formCustomDays.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleCustomDay(idx)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold font-crest border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#5a3518] text-[#f4d093] border-[#b88a44]'
                          : 'bg-[#FAF4E6] text-[#8B5A2B]/80 border-[#8B5A2B]/30'
                      }`}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Time & Reminder + Quick Presets */}
          <div className="bg-[#231207]/70 p-3.5 rounded-2xl border border-[#b88a44]/25 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-1">
                  {t('tasks.time')}
                </label>
                <input
                  type="time"
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                  className="w-full bg-[#EFEBE1] text-[#2C1E16] p-2.5 rounded-xl border-2 border-[#8B5A2B]/40 focus:border-[#8C3123] focus:outline-none text-sm font-mono font-bold shadow-inner"
                />
              </div>

              <div>
                <label className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-1">
                  {t('tasks.reminder')}
                </label>
                <label className="flex items-center gap-2.5 bg-[#EFEBE1] p-2.5 rounded-xl border-2 border-[#8B5A2B]/40 cursor-pointer shadow-inner">
                  <input
                    type="checkbox"
                    checked={formReminder}
                    onChange={(e) => setFormReminder(e.target.checked)}
                    className="w-4 h-4 accent-[#8C3123] rounded"
                  />
                  <span className="text-xs font-bold text-[#3B2818]">
                    {formReminder ? `🔔 ${t('tasks.reminderOn')}` : `🔕 ${t('tasks.reminderOff')}`}
                  </span>
                </label>
              </div>
            </div>

            {/* Quick Time Chips */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: t('tasks.presetMorning'), time: '08:00' },
                { label: t('tasks.presetNoon'), time: '13:00' },
                { label: t('tasks.presetEvening'), time: '20:00' },
                { label: t('tasks.presetNight'), time: '22:30' },
              ].map((preset) => (
                <button
                  key={preset.time}
                  type="button"
                  onClick={() => {
                    Haptics.impactAsync('light');
                    setFormTime(preset.time);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    formTime === preset.time
                      ? 'bg-[#5a3518] text-[#FFF3D6] border-[#d4a34b]'
                      : 'bg-black/25 text-[#d4b58a]/85 border-[#b88a44]/20 hover:bg-[#361d0d]'
                  }`}
                >
                  {preset.label} · {preset.time}
                </button>
              ))}
            </div>
          </div>

          {/* Priority & Estimated Duration */}
          <div className="bg-[#231207]/70 p-3.5 rounded-2xl border border-[#b88a44]/25 space-y-3">
            <div>
              <label className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-2">
                {t('tasks.priority')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'low', label: t('tasks.priorityLow') },
                    { id: 'medium', label: t('tasks.priorityMedium') },
                    { id: 'high', label: t('tasks.priorityHigh') },
                  ] as const
                ).map((p) => {
                  const isSelected = formPriority === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        Haptics.impactAsync('light');
                        setFormPriority(p.id);
                      }}
                      className={`py-2 rounded-xl text-xs font-crest font-bold border transition-all cursor-pointer ${
                        isSelected
                          ? p.id === 'high'
                            ? 'bg-[#8C3123] text-[#FFF3D6] border-[#f4d093]/70 shadow-sm'
                            : 'bg-[#5a3518] text-[#FFF3D6] border-[#d4a34b] shadow-sm'
                          : 'bg-black/25 text-[#d4b58a]/80 border-[#b88a44]/20 hover:bg-[#361d0d]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-2">
                {t('tasks.duration')}
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[5, 15, 30, 60].map((mins) => {
                  const isSelected = formDuration === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        Haptics.impactAsync('light');
                        setFormDuration(isSelected ? undefined : mins);
                      }}
                      className={`py-1.5 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#5a3518] text-[#FFF3D6] border-[#d4a34b]'
                          : 'bg-black/25 text-[#d4b58a]/85 border-[#b88a44]/20 hover:bg-[#361d0d]'
                      }`}
                    >
                      {mins} {t('tasks.minShort')}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Description / Notes */}
          <div>
            <label className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-1">
              {t('tasks.description')}
            </label>
            <textarea
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder={t('tasks.descriptionPlaceholder')}
              rows={2}
              className="w-full bg-[#EFEBE1] text-[#2C1E16] p-2.5 rounded-xl border-2 border-[#8B5A2B]/40 focus:border-[#8C3123] focus:outline-none text-xs leading-relaxed shadow-inner"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex gap-2.5">
            <Button onClick={handleSaveTaskForm} className="flex-1 !py-3.5">
              {editingTaskId ? t('tasks.updateTask') : t('tasks.saveTask')}
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
