import React, { useState, useEffect, useMemo } from 'react';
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
import { t } from '../../locales';
import confetti from 'canvas-confetti';

interface DailyTasksSheetProps {
  onClose: () => void;
}

const CATEGORY_CONFIG: Record<DailyTask['category'], { label: string; icon: any; color: string; bg: string; border: string }> = {
  health: { label: 'İlaç & Sağlık', icon: Pill, color: '#f43f5e', bg: 'bg-rose-950/40', border: 'border-rose-700/50' },
  habit: { label: 'Alışkanlık', icon: HeartPulse, color: '#10b981', bg: 'bg-emerald-950/40', border: 'border-emerald-700/50' },
  routine: { label: 'Rutin', icon: Sparkles, color: '#f59e0b', bg: 'bg-amber-950/40', border: 'border-amber-700/50' },
  work: { label: 'İş & Çalışma', icon: Briefcase, color: '#3b82f6', bg: 'bg-blue-950/40', border: 'border-blue-700/50' },
  personal: { label: 'Kişisel', icon: User, color: '#a855f7', bg: 'bg-purple-950/40', border: 'border-purple-700/50' },
};

const DAY_NAMES = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const FULL_DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export const DailyTasksSheet: React.FC<DailyTasksSheetProps> = ({ onClose }) => {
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

  useEffect(() => {
    loadTasks();
  }, []);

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
        dayName: DAY_NAMES[d.getDay()],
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
        time: formTime,
        reminder_enabled: formReminder,
        recurrence: formRecurrence,
        custom_days: formRecurrence === 'custom' ? formCustomDays : undefined,
      });
    }

    setIsTaskModalOpen(false);
  };

  const handleDeleteTask = async (id: string) => {
    if (confirm(t('tasks.deleteConfirm'))) {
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
      let label = `${dateNum} ${d.toLocaleDateString('tr-TR', { month: 'short' })} (${DAY_NAMES[d.getDay()]})`;
      if (i === 0) label = 'Bugün';
      if (i === 1) label = 'Dün';

      list.push({ dateStr, label, stats: dayStats });
    }
    return list;
  }, [logs, tasks, getCompletionStatsForDate]);

  return (
    <div className="flex flex-col h-full text-[#2C1E16] max-h-[85vh] overflow-hidden">
      {/* Header Tabs: Today vs History */}
      <div className="flex items-center justify-between pb-3 border-b border-[#8B5A2B]/30 gap-2 shrink-0">
        <div className="flex bg-[#1b0d06]/60 p-1 rounded-xl border border-[#b88a44]/40 shadow-inner">
          <button
            type="button"
            onClick={() => { Haptics.impactAsync('light'); setViewTab('today'); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-crest font-bold transition-all flex items-center gap-1.5 ${
              viewTab === 'today' 
                ? 'bg-gradient-to-r from-[#8C3123] to-[#5a1a10] text-[#f4d093] shadow-md border border-[#b88a44]/50' 
                : 'text-[#f4d093]/70 hover:text-[#f4d093]'
            }`}
          >
            <CheckSquare size={14} />
            <span>{t('tasks.today')}</span>
          </button>
          <button
            type="button"
            onClick={() => { Haptics.impactAsync('light'); setViewTab('history'); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-crest font-bold transition-all flex items-center gap-1.5 ${
              viewTab === 'history' 
                ? 'bg-gradient-to-r from-[#8C3123] to-[#5a1a10] text-[#f4d093] shadow-md border border-[#b88a44]/50' 
                : 'text-[#f4d093]/70 hover:text-[#f4d093]'
            }`}
          >
            <History size={14} />
            <span>{t('tasks.history')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleOpenNewTask}
          className="px-3.5 py-1.5 bg-gradient-to-r from-[#8C3123] to-[#5c1c12] hover:from-[#a03829] hover:to-[#6d2216] text-[#f4d093] font-crest font-bold text-xs rounded-xl border border-[#b88a44] shadow-md flex items-center gap-1.5 active:scale-95 transition-transform"
        >
          <Plus size={16} />
          <span className="hidden sm:inline">{t('tasks.newTask')}</span>
        </button>
      </div>

      {/* VIEW 1: TODAY / DATE VIEW */}
      {viewTab === 'today' && (
        <div className="flex-1 overflow-y-auto no-scrollbar py-3 space-y-4">
          
          {/* Calendar Day Slider Strip */}
          <div className="bg-gradient-to-b from-[#2b160b] to-[#1a0c05] p-2.5 rounded-2xl border border-[#b88a44]/40 shadow-lg space-y-2">
            <div className="flex items-center justify-between px-1 text-xs">
              <button 
                type="button" 
                onClick={() => shiftDay(-1)}
                className="p-1 rounded-lg hover:bg-white/10 text-[#f4d093] transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              
              <div className="flex items-center gap-2">
                <span className="font-crest font-bold text-sm gold-gradient-text uppercase tracking-wider">
                  {parseDateString(selectedDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                {!isViewingToday && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayStr)}
                    className="px-2 py-0.5 rounded-md text-[10px] bg-[#8C3123] text-[#f4d093] font-bold border border-[#b88a44]/40 active:scale-95"
                  >
                    Bugüne Dön
                  </button>
                )}
              </div>

              <button 
                type="button" 
                onClick={() => shiftDay(1)}
                className="p-1 rounded-lg hover:bg-white/10 text-[#f4d093] transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            {/* 7-Day horizontal chips */}
            <div className="grid grid-cols-7 gap-1">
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
                    className={`py-2 px-1 rounded-xl flex flex-col items-center gap-0.5 transition-all text-center border relative ${
                      day.isSelected
                        ? 'bg-gradient-to-b from-[#8C3123] to-[#45120a] border-[#f4d093] shadow-md scale-105 z-10'
                        : 'bg-[#140803]/60 border-[#b88a44]/20 hover:border-[#b88a44]/50 opacity-80'
                    }`}
                  >
                    <span className="text-[10px] font-crest font-semibold text-[#f4d093]/70 uppercase">
                      {day.dayName}
                    </span>
                    <span className="text-sm font-bold text-[#f4d093]">
                      {day.dayNum}
                    </span>
                    
                    {/* Completion status dot/ring */}
                    <div className="h-1.5 w-1.5 rounded-full mt-0.5">
                      {isFullyDone ? (
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#10b981]" />
                      ) : dayStats.completed > 0 ? (
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_#f59e0b]" />
                      ) : (
                        <div className="w-1.5 h-1.5 rounded-full bg-transparent" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Steampunk Daily Progress Meter */}
          <div className="p-3.5 bg-gradient-to-br from-[#FAF4E6] to-[#E9DEC6] rounded-2xl border-2 border-[#8B5A2B]/40 shadow-inner flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-crest font-bold text-[#3B2818]">
              <div className="flex items-center gap-2">
                <Award size={18} className="text-[#8C3123]" />
                <span className="uppercase tracking-wider">
                  {stats.total > 0 
                    ? `${stats.completed}/${stats.total} Görev Tamamlandı` 
                    : 'Planlanmış Görev Yok'}
                </span>
              </div>
              <span className="font-mono text-sm text-[#8C3123]">{stats.percentage}%</span>
            </div>

            {/* Brass Meter Bar */}
            <div className="w-full h-3 bg-[#3d2414]/30 rounded-full overflow-hidden p-0.5 border border-[#8B5A2B]/40">
              <motion.div 
                className="h-full bg-gradient-to-r from-[#8C3123] via-[#b88a44] to-[#10b981] rounded-full shadow-sm"
                initial={{ width: 0 }}
                animate={{ width: `${stats.percentage}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            </div>

            {stats.total > 0 && stats.completed === stats.total && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-bold font-crest pt-0.5">
                <Sparkles size={14} className="text-emerald-600 animate-pulse" />
                <span>{t('tasks.allCompleted')}</span>
              </div>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1 rounded-xl text-xs font-crest font-bold whitespace-nowrap transition-all border ${
                selectedCategory === 'all'
                  ? 'bg-[#5a3518] text-[#f4d093] border-[#b88a44] shadow'
                  : 'bg-[#FAF4E6]/50 text-[#5a3518] border-[#8B5A2B]/30 hover:bg-[#FAF4E6]'
              }`}
            >
              Tümü ({tasks.filter(t => isTaskScheduledForDate(t, selectedDate)).length})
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
                  className={`px-2.5 py-1 rounded-xl text-xs font-crest font-bold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#5a3518] text-[#f4d093] border-[#b88a44] shadow'
                      : 'bg-[#FAF4E6]/50 text-[#5a3518] border-[#8B5A2B]/30 hover:bg-[#FAF4E6]'
                  }`}
                >
                  <cat.icon size={13} style={{ color: cat.color }} />
                  <span>{cat.label}</span>
                  <span className="opacity-60 text-[10px]">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Task Items List */}
          <div className="space-y-2.5">
            {scheduledTasks.length === 0 ? (
              <div className="text-center py-10 bg-[#FAF4E6]/40 rounded-2xl border-2 border-dashed border-[#8B5A2B]/30 p-6 space-y-2">
                <CheckSquare size={36} className="mx-auto text-[#8B5A2B]/40" />
                <h4 className="font-crest font-bold text-sm text-[#3B2818]">{t('tasks.noTasksToday')}</h4>
                <p className="text-xs text-[#7A5C43] max-w-xs mx-auto">{t('tasks.noTasksSub')}</p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleOpenNewTask}
                    className="px-4 py-2 bg-[#8C3123] hover:bg-[#a03829] text-[#f4d093] font-crest font-bold text-xs rounded-xl border border-[#b88a44] shadow active:scale-95 transition-all inline-flex items-center gap-1.5"
                  >
                    <Plus size={16} /> {t('tasks.newTask')}
                  </button>
                </div>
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
                    className={`p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3 shadow-md relative overflow-hidden group ${
                      isCompleted 
                        ? 'bg-[#E7DECD]/80 border-[#b88a44]/30 opacity-75' 
                        : 'bg-[#FAF4E6] border-[#8B5A2B]/40 hover:border-[#8C3123]'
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
                          <span>{cat.label}</span>
                        </span>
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
                              <Bell size={11} className="text-amber-600" title="Hatırlatıcı Açık" />
                            )}
                          </span>
                        )}

                        <span className="text-[#8B5A2B]/60">•</span>

                        <span>
                          {task.recurrence === 'everyday' ? 'Her Gün' :
                           task.recurrence === 'weekdays' ? 'Hafta İçi' :
                           task.recurrence === 'weekends' ? 'Hafta Sonu' :
                           (task.custom_days?.map(d => DAY_NAMES[d]).join(', ') || 'Özel')}
                        </span>
                      </div>
                    </div>

                    {/* Actions: Edit & Delete */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleOpenEditTask(task); }}
                        className="p-1.5 rounded-lg text-[#5A381E] hover:text-[#8C3123] hover:bg-black/5 transition-colors"
                        title="Düzenle"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleDeleteTask(task.id); }}
                        className="p-1.5 rounded-lg text-[#5A381E] hover:text-rose-700 hover:bg-black/5 transition-colors"
                        title="Sil"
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
        <div className="flex-1 overflow-y-auto no-scrollbar py-3 space-y-4">
          <div className="p-4 bg-gradient-to-br from-[#FAF4E6] to-[#E9DEC6] rounded-2xl border-2 border-[#8B5A2B]/40 shadow-inner flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#8C3123] to-[#45120a] border border-[#b88a44] flex items-center justify-center text-[#f4d093] shadow-md">
                <Flame size={24} className="text-amber-400" />
              </div>
              <div>
                <h3 className="font-crest font-bold text-sm text-[#3B2818] uppercase tracking-wider">
                  Görev & Alışkanlık Geçmişi
                </h3>
                <p className="text-xs text-[#7A5C43]">
                  Hangi gün hangi ilaçları ve görevleri yaptığınızı inceleyin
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
                  className={`p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between cursor-pointer ${
                    isSelected 
                      ? 'bg-[#E7DECD] border-[#8C3123] shadow-md' 
                      : 'bg-[#FAF4E6] border-[#8B5A2B]/30 hover:border-[#8B5A2B]'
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
                          ? `${item.stats.completed}/${item.stats.total} görev tamamlandı` 
                          : 'Planlı görev yok'}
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

      {/* CREATE / EDIT TASK MODAL */}
      <AnimatePresence>
        {isTaskModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[90] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="w-full max-w-lg bg-gradient-to-b from-[#FAF4E6] to-[#E9DEC6] p-5 md:p-6 rounded-3xl border-4 border-[#8B5A2B] shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar relative text-[#2C1E16]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-[#8B5A2B]/30 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#8C3123] text-[#f4d093] flex items-center justify-center">
                    <CheckSquare size={18} />
                  </div>
                  <h3 className="font-crest font-bold text-base md:text-lg text-[#3B2818] uppercase tracking-wider">
                    {editingTaskId ? t('tasks.editTask') : t('tasks.newTask')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="p-1 rounded-lg text-[#8B5A2B] hover:text-[#3B2818] transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Form Fields */}
              <div className="space-y-4">
                {/* Title */}
                <div>
                  <label className="text-xs font-crest font-bold text-[#7A5C43] uppercase tracking-wider block mb-1">
                    {t('tasks.taskTitle')} *
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder={t('tasks.taskTitlePlaceholder')}
                    autoFocus
                    className="w-full bg-[#FAF4E6] text-[#2C1E16] p-3 rounded-xl border-2 border-[#8B5A2B]/40 focus:border-[#8C3123] focus:outline-none text-sm font-medium shadow-inner"
                  />
                </div>

                {/* Category Pills */}
                <div>
                  <label className="text-xs font-crest font-bold text-[#7A5C43] uppercase tracking-wider block mb-1.5">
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
                          className={`p-2 rounded-xl border flex items-center gap-2 transition-all text-xs font-bold text-left ${
                            isSelected
                              ? 'bg-[#5a3518] text-[#f4d093] border-[#b88a44] shadow'
                              : 'bg-[#FAF4E6] text-[#3B2818] border-[#8B5A2B]/30 hover:border-[#8B5A2B]'
                          }`}
                        >
                          <cat.icon size={15} style={{ color: cat.color }} />
                          <span className="truncate">{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Recurrence Selection */}
                <div>
                  <label className="text-xs font-crest font-bold text-[#7A5C43] uppercase tracking-wider block mb-1.5">
                    {t('tasks.recurrence')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {[
                      { key: 'everyday', label: 'Her Gün' },
                      { key: 'weekdays', label: 'Hafta İçi' },
                      { key: 'weekends', label: 'Hafta Sonu' },
                      { key: 'custom', label: 'Özel Günler' }
                    ].map((rec) => {
                      const isSelected = formRecurrence === rec.key;
                      return (
                        <button
                          key={rec.key}
                          type="button"
                          onClick={() => { Haptics.impactAsync('light'); setFormRecurrence(rec.key as any); }}
                          className={`py-2 px-1.5 rounded-xl text-xs font-crest font-bold text-center border transition-all ${
                            isSelected
                              ? 'bg-[#8C3123] text-[#f4d093] border-[#b88a44] shadow'
                              : 'bg-[#FAF4E6] text-[#3B2818] border-[#8B5A2B]/30'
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
                      {DAY_NAMES.map((name, idx) => {
                        const isSelected = formCustomDays.includes(idx);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleCustomDay(idx)}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-bold font-crest border transition-all ${
                              isSelected
                                ? 'bg-[#5a3518] text-[#f4d093] border-[#b88a44]'
                                : 'bg-[#FAF4E6] text-[#8B5A2B]/70 border-[#8B5A2B]/20'
                            }`}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Time & Reminder */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-xs font-crest font-bold text-[#7A5C43] uppercase tracking-wider block mb-1">
                      {t('tasks.time')}
                    </label>
                    <div className="relative">
                      <input
                        type="time"
                        value={formTime}
                        onChange={(e) => setFormTime(e.target.value)}
                        className="w-full bg-[#FAF4E6] text-[#2C1E16] p-2.5 rounded-xl border-2 border-[#8B5A2B]/40 focus:border-[#8C3123] focus:outline-none text-sm font-mono font-bold shadow-inner"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-crest font-bold text-[#7A5C43] uppercase tracking-wider block mb-1">
                      {t('tasks.reminder')}
                    </label>
                    <label className="flex items-center gap-2.5 bg-[#FAF4E6] p-2.5 rounded-xl border-2 border-[#8B5A2B]/40 cursor-pointer shadow-inner">
                      <input
                        type="checkbox"
                        checked={formReminder}
                        onChange={(e) => setFormReminder(e.target.checked)}
                        className="w-4 h-4 accent-[#8C3123] rounded"
                      />
                      <span className="text-xs font-bold text-[#3B2818]">
                        {formReminder ? '🔔 Bildirim Açık' : '🔕 Bildirim Kapalı'}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Description / Notes */}
                <div>
                  <label className="text-xs font-crest font-bold text-[#7A5C43] uppercase tracking-wider block mb-1">
                    {t('tasks.description')}
                  </label>
                  <textarea
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder={t('tasks.descriptionPlaceholder')}
                    rows={2}
                    className="w-full bg-[#FAF4E6] text-[#2C1E16] p-2.5 rounded-xl border-2 border-[#8B5A2B]/40 focus:border-[#8C3123] focus:outline-none text-xs leading-relaxed shadow-inner"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex gap-2">
                <Button
                  onClick={handleSaveTaskForm}
                  className="flex-1 !py-3 font-crest font-bold"
                >
                  {editingTaskId ? t('tasks.updateTask') : t('tasks.saveTask')}
                </Button>
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="px-4 py-3 bg-[#EFEBE1] text-[#3B2818] font-crest font-bold text-xs rounded-xl border border-[#8B5A2B]/40 hover:bg-[#FAF4E6]"
                >
                  İptal
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
