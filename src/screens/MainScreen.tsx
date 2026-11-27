import React, { useEffect, useState, useRef } from 'react';
import { useGoalStore } from '../store/useGoalStore';
import { useNoteStore } from '../store/useNoteStore';
import { useJournalStore } from '../store/useJournalStore';
import { GoalCard } from '../components/timeline/GoalCard';
import { StickyNote } from '../components/ui/StickyNote';
import { BottomSheet } from '../components/ui/BottomSheet';
import { Button } from '../components/ui/Button';
import { DailyTasksSheet } from '../components/tasks/DailyTasksSheet';
import { SettingsSheet } from '../components/settings/SettingsSheet';
import { JournalSheet } from '../components/ui/JournalSheet';
import { SuccessAlbum } from '../components/timeline/SuccessAlbum';
import { CONSTANTS } from '../store/constants';
import { Plus, CheckCircle, Image as ImageIcon, Shield, BookOpen, X, Search, Trash2, Edit3, Settings, CheckSquare, RotateCcw, StickyNote as StickyNoteIcon, Target, Flame, Clock, Award, Check, Pin, Tag, Flag, Download } from 'lucide-react';
import { Haptics } from '../utils/haptics';
import { Goal } from '../db/schema';
import { pickImage } from '../utils/fileSystem';
import { t, setLocale, getLocale } from '../locales';
import { RichTextToolbar } from '../components/ui/RichTextToolbar';
import { getFontFamilyCSS } from '../constants/typography';
import { NOTE_PAPER_THEMES, getNoteTheme } from '../constants/noteThemes';
import confetti from 'canvas-confetti';
import { requestNotificationPermission } from '../utils/notifications';
import { AppLockScreen } from '../components/ui/AppLockScreen';
import { FeedbackOverlay } from '../components/ui/FeedbackOverlay';
import { CrestLogo } from '../components/ui/CrestLogo';
import { useAuthStore } from '../store/useAuthStore';
import { insertPlainTextAtCursor, sanitizeNoteContent } from '../utils/sanitizeText';
import { useDailyTaskStore, getTodayString } from '../store/useDailyTaskStore';
import { askConfirm, showToast } from '../store/useFeedbackStore';
import { usePwaStore } from '../store/usePwaStore';

export const MainScreen: React.FC = () => {
  const { goals, goalLogs, completedGoalsCount, loadGoals, createGoal, updateGoal, deleteGoal, completeGoal, reopenGoal, loadLogsForGoal, addLogToGoal, deleteGoalLog } = useGoalStore();
  const { notes, loadNotes, createNote, updateNote, removeNote } = useNoteStore();
  const { loadJournal, viewMode: journalViewMode } = useJournalStore();
  const { tasks: dailyTasks, logs: dailyLogs, loadTasks: loadDailyTasks, isTaskScheduledForDate, isTaskCompletedOnDate } = useDailyTaskStore();

  const [activeTab, setActiveTab] = useState<'notes' | 'goals' | 'tasks' | 'journal'>('notes');
  const [taskAddTrigger, setTaskAddTrigger] = useState(0);
  const [journalAddTrigger, setJournalAddTrigger] = useState(0);
  const [bottomSheetView, setBottomSheetView] = useState<string | null>(null);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const noteEditorRef = useRef<HTMLDivElement>(null);
  const logEditorRef = useRef<HTMLDivElement>(null);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteFontFamily, setNewNoteFontFamily] = useState('handwriting');
  const [newNoteFontSize, setNewNoteFontSize] = useState(24);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [newNoteColor, setNewNoteColor] = useState('yellow');
  const [newNotePinned, setNewNotePinned] = useState(false);
  const [newNoteTag, setNewNoteTag] = useState('');
  const [showNoteColorPicker, setShowNoteColorPicker] = useState(false);
  const [showNoteHighlighterPicker, setShowNoteHighlighterPicker] = useState(false);

  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalIsTimed, setNewGoalIsTimed] = useState(false);
  const [newGoalEndDate, setNewGoalEndDate] = useState('');
  const [newGoalPriority, setNewGoalPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [newGoalCategory, setNewGoalCategory] = useState<'personal' | 'health' | 'career' | 'finance' | 'learning'>('personal');
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);

  const [logContent, setLogContent] = useState('');
  const [logImage, setLogImage] = useState<string | null>(null);
  const [logFontFamily, setLogFontFamily] = useState('handwriting');
  const [logFontSize, setLogFontSize] = useState(20);
  const [showLogColorPicker, setShowLogColorPicker] = useState(false);
  const [showLogHighlighterPicker, setShowLogHighlighterPicker] = useState(false);

  const [goalLogActiveTab, setGoalLogActiveTab] = useState<'new' | 'history'>('new');

  const [motivationMessage, setMotivationMessage] = useState<string | null>(null);

  // App Lock (PIN) & Language States
  const [appPin, setAppPin] = useState<string>(() => localStorage.getItem('crest_app_pin') || '');
  const [isLocked, setIsLocked] = useState<boolean>(() => !!localStorage.getItem('crest_app_pin'));
  const [currentLang, setCurrentLang] = useState<string>(() => getLocale());

  // Firebase Auth & PWA initialization
  const initAuth = useAuthStore((s) => s.initAuth);
  const { isInstalled, initPwa, installApp } = usePwaStore();

  useEffect(() => {
    initAuth();
    initPwa();
  }, [initAuth, initPwa]);

  const handleInstallPwa = async () => {
    Haptics.impactAsync('medium');
    const result = await installApp();
    if (result === 'accepted') {
      Haptics.notificationAsync('success');
      showToast(t('app.pwaInstallSuccess'), 'success');
    } else if (result === 'installed') {
      showToast(t('app.pwaAlreadyInstalled'), 'info');
    } else if (result === 'ios') {
      showToast(t('app.pwaIosHint'), 'info');
    } else if (result === 'manual') {
      showToast(t('app.pwaManualHint'), 'info');
    }
  };

  const handleLanguageChange = (langCode: string) => {
    Haptics.notificationAsync('success');
    setLocale(langCode);
    setCurrentLang(langCode);
  };

  const inkColors = [
    { label: 'Espresso', color: '#2C1E16' },
    { label: 'Kızıl / Mühür', color: '#8C3123' },
    { label: 'Koyu Lacivert', color: '#1A365D' },
    { label: 'Zümrüt Yeşil', color: '#1B4332' },
    { label: 'Altın Kahve', color: '#8B5A2B' },
  ];

  const highlightColors = [
    { label: 'Şeffaf', color: 'transparent' },
    { label: 'Pastel Sarı', color: '#FFF3B0' },
    { label: 'Pastel Yeşil', color: '#D8F3DC' },
    { label: 'Pastel Pembe', color: '#FDE2E4' },
    { label: 'Pastel Mavi', color: '#E0FAFF' },
  ];

  const applyFormat = (command: string, value: string | undefined = undefined) => {
    Haptics.impactAsync('light');
    document.execCommand(command, false, value);
  };

  useEffect(() => {
    loadGoals();
    loadNotes();
    loadDailyTasks();
    requestNotificationPermission();
  }, [loadGoals, loadNotes, loadDailyTasks]);

  useEffect(() => {
    const handleDataSynced = () => {
      loadGoals();
      loadNotes();
      loadJournal();
      loadDailyTasks();
    };
    window.addEventListener('crest:data-synced', handleDataSynced);
    return () => window.removeEventListener('crest:data-synced', handleDataSynced);
  }, [loadGoals, loadNotes, loadJournal, loadDailyTasks]);

  // Sync Note contentEditable
  useEffect(() => {
    if (bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_NOTE && noteEditorRef.current) {
      if (noteEditorRef.current.innerHTML !== newNoteContent) {
        noteEditorRef.current.innerHTML = newNoteContent || '';
      }
    }
  }, [bottomSheetView, editingNoteId]);

  // Sync Goal Log contentEditable
  useEffect(() => {
    if (bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.GOAL_DETAILS && logEditorRef.current) {
      if (logEditorRef.current.innerHTML !== logContent) {
        logEditorRef.current.innerHTML = logContent || '';
      }
    }
  }, [bottomSheetView, goalLogActiveTab, selectedGoal]);

  const handlePastePlain = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    insertPlainTextAtCursor(text);
  };

  const openEditNoteSheet = (note: any) => {
    setEditingNoteId(note.id);
    setNewNoteContent(note.content);
    setNewNoteColor(note.color_theme);
    setNewNoteFontFamily(note.font_family || 'handwriting');
    setNewNoteFontSize(note.font_size || 24);
    setNewNotePinned(!!note.is_pinned);
    setNewNoteTag(note.tag || '');
    openSheet(CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_NOTE);
  };

  const openEditGoalSheet = (goal: Goal) => {
    setEditingGoalId(goal.id);
    setNewGoalTitle(goal.title);
    setNewGoalIsTimed(goal.is_timed);
    setNewGoalEndDate(goal.end_date ? new Date(goal.end_date).toISOString().slice(0, 16) : '');
    setNewGoalPriority(goal.priority || 'medium');
    setNewGoalCategory(goal.category || 'personal');
    openSheet(CONSTANTS.BOTTOM_SHEET_VIEWS.EDIT_GOAL);
  };

  const openSheet = (view: string) => {
    Haptics.impactAsync('light');
    setBottomSheetView(view);
  };

  const closeSheet = () => {
    setBottomSheetView(null);
    setSelectedGoal(null);
    setEditingGoalId(null);
    setEditingNoteId(null);
    setNewNoteContent('');
    setNewNotePinned(false);
    setNewNoteTag('');
    setNewGoalTitle('');
    setNewGoalIsTimed(false);
    setNewGoalEndDate('');
    setNewGoalPriority('medium');
    setNewGoalCategory('personal');
    setLogContent('');
    setLogImage(null);
    setShowNoteColorPicker(false);
    setShowNoteHighlighterPicker(false);
    setShowLogColorPicker(false);
    setShowLogHighlighterPicker(false);
    setGoalLogActiveTab('new');
  };

  const handleSaveNote = async () => {
    let content = noteEditorRef.current ? noteEditorRef.current.innerHTML : newNoteContent;
    content = sanitizeNoteContent(content);
    if (content && content.trim() && content !== '<br>') {
      if (editingNoteId) {
        await updateNote(editingNoteId, {
          content,
          color_theme: newNoteColor,
          font_family: newNoteFontFamily,
          font_size: newNoteFontSize,
          is_bold: false,
          is_italic: false,
          is_pinned: newNotePinned,
          tag: newNoteTag,
        });
      } else {
        await createNote(content, newNoteColor, newNoteFontFamily, newNoteFontSize, false, false, {
          is_pinned: newNotePinned,
          tag: newNoteTag,
        });
      }
      closeSheet();
    }
  };

  const handleCreateGoal = async () => {
    if (newGoalTitle.trim()) {
      const endDate = newGoalIsTimed && newGoalEndDate ? new Date(newGoalEndDate).toISOString() : undefined;
      const created = await createGoal(newGoalTitle.trim(), newGoalIsTimed, endDate, {
        priority: newGoalPriority,
        category: newGoalCategory,
      });
      const initialContent = logEditorRef.current ? logEditorRef.current.innerHTML : logContent;
      if (created && ((initialContent && initialContent.trim() && initialContent !== '<br>') || logImage)) {
        await addLogToGoal(created.id, initialContent, logImage, {
          font_family: logFontFamily,
          font_size: logFontSize,
          is_bold: false,
          is_italic: false,
        });
      }
      if (logEditorRef.current) logEditorRef.current.innerHTML = '';
      closeSheet();
    }
  };

  const handleUpdateGoal = async () => {
    if (editingGoalId && newGoalTitle.trim()) {
      const endDate = newGoalIsTimed && newGoalEndDate ? new Date(newGoalEndDate).toISOString() : null;
      await updateGoal(editingGoalId, {
        title: newGoalTitle,
        is_timed: newGoalIsTimed,
        end_date: endDate,
        priority: newGoalPriority,
        category: newGoalCategory,
      });
      if (selectedGoal && selectedGoal.id === editingGoalId) {
        setSelectedGoal(prev => prev ? { ...prev, title: newGoalTitle, is_timed: newGoalIsTimed, end_date: endDate, priority: newGoalPriority, category: newGoalCategory } : null);
      }
      closeSheet();
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    const ok = await askConfirm({
      title: t('goals.delete'),
      message: t('goals.deleteConfirm'),
      confirmLabel: t('app.delete'),
      danger: true,
    });
    if (ok) {
      await deleteGoal(goalId);
      closeSheet();
    }
  };

  const handleCompleteGoal = async (goal: Goal) => {
    await completeGoal(goal.id);
    Haptics.notificationAsync('success');
    setSelectedGoal(prev => prev ? { ...prev, status: "completed" } : null);
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#8C3123', '#F9F6F0', '#D4C5B3', '#FFD700']
    });

    // Show motivation message
    const msgs = t('rewards.congrats') as unknown as string[];
    const msg = msgs[Math.floor(Math.random() * msgs.length)];
    setMotivationMessage(msg);
    setTimeout(() => setMotivationMessage(null), 3000);
    closeSheet();
  };

  const handleAddLog = async () => {
    const content = logEditorRef.current ? logEditorRef.current.innerHTML : logContent;
    if (selectedGoal && ((content && content.trim() && content !== '<br>') || logImage)) {
      await addLogToGoal(selectedGoal.id, content, logImage, { font_family: logFontFamily, font_size: logFontSize, is_bold: false, is_italic: false });
      setLogContent('');
      if (logEditorRef.current) logEditorRef.current.innerHTML = '';
      setLogImage(null);
      await loadLogsForGoal(selectedGoal.id);
      setGoalLogActiveTab('history');
    }
  };

  const selectImage = async () => {
    const uri = await pickImage();
    if (uri) setLogImage(uri);
  };

  const handleLockNow = () => {
    if (!appPin) {
      showToast(t('app.pinNeedSet'), 'info');
      return;
    }
    closeSheet();
    Haptics.impactAsync('heavy');
    setIsLocked(true);
  };

  const [goalFilter, setGoalFilter] = useState<'all_active' | 'timed' | 'completed'>('all_active');

  // Filtered notes & goals by search query and pills (Pinned notes always appear first)
  const filteredNotes = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = !q
      ? [...notes]
      : notes.filter((n) => {
        const plainText = n.content.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').toLowerCase();
        return plainText.includes(q) || (n.tag && n.tag.toLowerCase().includes(q));
      });
    return list.sort((a, b) => Number(!!b.is_pinned) - Number(!!a.is_pinned));
  }, [notes, searchQuery]);

  const activeGoals = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return goals.filter(g => g.status === 'active' && (!q || g.title.toLowerCase().includes(q)));
  }, [goals, searchQuery]);

  const completedGoals = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return goals.filter(g => g.status === 'completed' && (!q || g.title.toLowerCase().includes(q)));
  }, [goals, searchQuery]);

  const displayedGoals = React.useMemo(() => {
    if (goalFilter === 'completed') return completedGoals;
    if (goalFilter === 'timed') return activeGoals.filter(g => g.is_timed);
    return activeGoals;
  }, [goalFilter, activeGoals, completedGoals]);

  // Determine available note themes based on rewards
  const availableNoteThemes = React.useMemo(() => {
    return NOTE_PAPER_THEMES.filter(
      (theme) => !theme.rewardMinGoals || completedGoalsCount >= theme.rewardMinGoals
    );
  }, [completedGoalsCount]);

  const activeNewNoteTheme = getNoteTheme(newNoteColor);

  const todayStr = getTodayString();
  const todayPendingCount = dailyTasks.filter(
    t => isTaskScheduledForDate(t, todayStr) && !isTaskCompletedOnDate(t.id, todayStr)
  ).length;

  if (isLocked && appPin) {
    return <AppLockScreen onUnlock={() => setIsLocked(false)} correctPin={appPin} />;
  }

  return (
    <div className="flex flex-col h-[100dvh] w-full max-w-[100vw] bg-steampunk-leather text-[#2C1E16] font-sans overflow-hidden">

      {/* Motivation Toast */}
      {motivationMessage && (
        <div className="fixed top-10 left-0 right-0 flex justify-center z-50 pointer-events-none animate-bounce">
          <div className="bg-parchment text-[#4a2d18] px-6 py-3 md:px-8 md:py-4 rounded-xl font-crest text-lg md:text-xl font-bold uppercase tracking-widest shadow-2xl border-2 border-[#b88a44] mx-4 text-center">
            {motivationMessage}
          </div>
        </div>
      )}

      {/* Header */}
      <header className="flex justify-between items-center px-5 sm:px-7 md:px-11 pt-3.5 pb-3 md:pt-5 md:pb-3.5 max-w-5xl mx-auto w-full shrink-0 z-20">
        {/* Bespoke Brand Lockup */}
        <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
          <CrestLogo size={44} className="md:w-12 md:h-12" />
          <div className="flex flex-col justify-center min-w-0">
            <h1 className="text-[26px] md:text-[34px] gold-gradient-text font-bold tracking-[0.14em] leading-none">
              CREST
            </h1>
            <span
              className="text-[11px] md:text-xs italic text-[#d4b58a]/80 tracking-wide leading-tight mt-0.5 truncate"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {t('app.subtitle')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallPwa}
              title={t('app.pwaInstall')}
              aria-label={t('app.pwaInstall')}
              className="px-3 h-10 md:h-11 rounded-full bg-gradient-to-b from-[#5a3518] to-[#251307] border-2 border-[#b88a44] text-[#f4d093] hover:border-[#f4d093] shadow-[0_4px_12px_rgba(0,0,0,0.6)] flex items-center gap-1.5 text-[11px] font-crest font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer"
            >
              <Download size={15} className="shrink-0" />
              <span>{t('app.pwaInstallShort')}</span>
            </button>
          )}
          <button
            onClick={() => openSheet(CONSTANTS.BOTTOM_SHEET_VIEWS.SETTINGS)}
            title={t('app.settings')}
            aria-label={t('app.settings')}
            className="brass-btn relative w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full active:scale-95 transition-transform shrink-0 cursor-pointer"
          >
            <Settings size={20} className="text-[#f4d093]" />
          </button>
        </div>
      </header>

      {/* Parchment Page & Hanging Ribbon Bookmarks */}
      <main className="flex-1 flex flex-col px-4 sm:px-6 md:px-10 pb-2 md:pb-3 max-w-5xl mx-auto overflow-hidden relative z-10 w-full">

        {/* Parchment Box (Scrollable Content Container - ALL CORNERS ROUNDED) */}
        <div className="bg-parchment flex-1 rounded-2xl relative overflow-hidden z-20 shadow-2xl p-3.5 md:p-6 w-full flex flex-col border-2 border-[#8B5A2B]/40">
          {/* Corner Rivets */}
          <div className="rivet top-2.5 left-2.5 md:top-4 md:left-4 scale-75 md:scale-100"></div>
          <div className="rivet top-2.5 right-2.5 md:top-4 md:right-4 scale-75 md:scale-100"></div>
          <div className="rivet bottom-2.5 left-2.5 md:bottom-4 md:left-4 scale-75 md:scale-100"></div>
          <div className="rivet bottom-2.5 right-2.5 md:bottom-4 md:right-4 scale-75 md:scale-100"></div>

          {/* Unified Search Bar (Notes, Goals, and Journal Bookshelf) */}
          {(activeTab === 'notes' || activeTab === 'goals' || (activeTab === 'journal' && journalViewMode === 'bookshelf')) && (
            <div className="relative mt-1.5 mb-3 px-2 max-w-xl mx-auto w-full shrink-0 z-20">
              <div className="relative flex items-center">
                <Search size={18} className="absolute left-3.5 text-[#8B5A2B]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('app.searchPlaceholder')}
                  className="w-full bg-[#EAD8B7]/80 text-[#2C1E16] placeholder-[#8B5A2B]/70 pl-10 pr-9 py-2 rounded-xl border border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] shadow-inner text-sm font-medium transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 text-[#8B5A2B] hover:text-[#8C3123]"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* GOALS FILTER PILLS (Mobile-fitted 3-column grid, zero overflow) */}
          {activeTab === 'goals' && (
            <div className="grid grid-cols-3 gap-1.5 mb-3 max-w-xl mx-auto w-full px-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  Haptics.impactAsync('light');
                  setGoalFilter('all_active');
                }}
                className={`py-2 px-1.5 sm:px-3 rounded-xl font-crest text-[11px] sm:text-xs font-bold transition-all border flex items-center justify-center gap-1 cursor-pointer min-w-0 ${goalFilter === 'all_active'
                  ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-md ring-1 ring-[#b88a44]/50'
                  : 'bg-[#E2CEAB]/90 text-[#3B2818] border-[#8B5A2B]/40 hover:bg-[#FAF4E6] shadow-xs'
                  }`}
              >
                <Flame size={13} className={goalFilter === 'all_active' ? 'text-amber-400 shrink-0' : 'text-[#8C3123] shrink-0'} />
                <span className="truncate">{t('goals.filterActive')}</span>
                <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full shrink-0 ${goalFilter === 'all_active' ? 'bg-white/15 text-[#f4d093]' : 'bg-[#3B2818]/10 text-[#4A2D18]'}`}>
                  {activeGoals.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  Haptics.impactAsync('light');
                  setGoalFilter('timed');
                }}
                className={`py-2 px-1.5 sm:px-3 rounded-xl font-crest text-[11px] sm:text-xs font-bold transition-all border flex items-center justify-center gap-1 cursor-pointer min-w-0 ${goalFilter === 'timed'
                  ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-md ring-1 ring-[#b88a44]/50'
                  : 'bg-[#E2CEAB]/90 text-[#3B2818] border-[#8B5A2B]/40 hover:bg-[#FAF4E6] shadow-xs'
                  }`}
              >
                <Clock size={13} className={goalFilter === 'timed' ? 'text-[#f4d093] shrink-0' : 'text-[#8C3123] shrink-0'} />
                <span className="truncate">{t('goals.filterTimed')}</span>
                <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full shrink-0 ${goalFilter === 'timed' ? 'bg-white/15 text-[#f4d093]' : 'bg-[#3B2818]/10 text-[#4A2D18]'}`}>
                  {activeGoals.filter(g => g.is_timed).length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  Haptics.impactAsync('light');
                  setGoalFilter('completed');
                }}
                className={`py-2 px-1.5 sm:px-3 rounded-xl font-crest text-[11px] sm:text-xs font-bold transition-all border flex items-center justify-center gap-1 cursor-pointer min-w-0 ${goalFilter === 'completed'
                  ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-md ring-1 ring-[#b88a44]/50'
                  : 'bg-[#E2CEAB]/90 text-[#3B2818] border-[#8B5A2B]/40 hover:bg-[#FAF4E6] shadow-xs'
                  }`}
              >
                <Award size={13} className={goalFilter === 'completed' ? 'text-amber-300 shrink-0' : 'text-[#7d5620] shrink-0'} />
                <span className="truncate">{t('goals.filterCompleted')}</span>
                <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full shrink-0 ${goalFilter === 'completed' ? 'bg-white/15 text-[#f4d093]' : 'bg-[#3B2818]/10 text-[#4A2D18]'}`}>
                  {completedGoals.length}
                </span>
              </button>
            </div>
          )}

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col">
            {activeTab === 'notes' ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 pt-2 pb-24 px-2 md:px-6 justify-items-center">
                {filteredNotes.length === 0 ? (
                  <p className="col-span-full text-[#8B5A2B] text-lg md:text-xl font-handwriting mt-10 opacity-70 text-center px-4">
                    {searchQuery ? t('notes.noSearchMatch') : t('notes.noNotesMessage')}
                  </p>
                ) : (
                  filteredNotes.map(note => <StickyNote key={note.id} note={note} onClick={() => openEditNoteSheet(note)} />)
                )}
              </div>
            ) : activeTab === 'goals' ? (
              <div className="space-y-3 pt-1 pb-24 max-w-xl mx-auto w-full px-1">
                {displayedGoals.length === 0 ? (
                  <div className="text-center py-12 px-5 bg-[#FAF4E6]/45 rounded-2xl border-2 border-dashed border-[#8B5A2B]/35 mt-3 space-y-2.5 flex flex-col items-center">
                    <div className="w-12 h-12 rounded-2xl bg-[#3B2818]/10 border border-[#8B5A2B]/30 flex items-center justify-center text-[#8B5A2B]">
                      {goalFilter === 'completed' ? <Award size={24} /> : goalFilter === 'timed' ? <Clock size={24} /> : <Target size={24} />}
                    </div>
                    <p className="text-[#5A381E] text-sm sm:text-base font-crest font-bold">
                      {searchQuery
                        ? t('goals.noSearchMatch')
                        : goalFilter === 'completed'
                          ? t('goals.noCompletedMessage')
                          : goalFilter === 'timed'
                            ? t('goals.noTimedMessage')
                            : t('goals.noActiveMessage')}
                    </p>
                  </div>
                ) : (
                  displayedGoals.map(goal => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      onClick={() => {
                        setSelectedGoal(goal);
                        loadLogsForGoal(goal.id);
                        setGoalLogActiveTab(goal.status === 'completed' ? 'history' : 'new');
                        openSheet(CONSTANTS.BOTTOM_SHEET_VIEWS.GOAL_DETAILS);
                      }}
                    />
                  ))
                )}
              </div>
            ) : activeTab === 'tasks' ? (
              <div className="max-w-2xl mx-auto w-full flex-1 flex flex-col overflow-hidden px-1 pt-1">
                <DailyTasksSheet onClose={() => setActiveTab('notes')} newTaskTrigger={taskAddTrigger} />
              </div>
            ) : (
              <div className="w-full flex-1 flex flex-col overflow-hidden px-1 pt-1">
                <JournalSheet embedded addTrigger={journalAddTrigger} searchQuery={searchQuery} />
              </div>
            )}
          </div>

          {/* Unified Floating Add Plus Button (Bottom-Right inside notebook with clean margin) */}
          {bottomSheetView === null && (
            <button
              type="button"
              onClick={() => {
                Haptics.impactAsync('medium');
                if (activeTab === 'tasks') {
                  setTaskAddTrigger((n) => n + 1);
                  return;
                }
                if (activeTab === 'journal') {
                  setJournalAddTrigger((n) => n + 1);
                  return;
                }
                setEditingNoteId(null);
                setNewNoteContent('');
                setNewNoteColor('yellow');
                setNewNoteFontFamily('handwriting');
                setNewNoteFontSize(24);
                setEditingGoalId(null);
                setNewGoalTitle('');
                setNewGoalIsTimed(false);
                setNewGoalEndDate('');
                openSheet(activeTab === 'goals' ? CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_GOAL : CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_NOTE);
              }}
              className="brass-btn absolute bottom-5 right-5 md:bottom-6 md:right-6 w-13 h-13 md:w-14 md:h-14 flex items-center justify-center rounded-full active:scale-95 transition-transform cursor-pointer z-30"
              title={t('notes.addNew')}
              aria-label={t('notes.addNew')}
            >
              <Plus size={26} className="text-[#f4d093] drop-shadow-md" strokeWidth={3} />
            </button>
          )}
        </div>

        {/* Hanging Ribbon Bookmarks Navigation */}
        <nav
          aria-label="Notebook Bookmarks"
          className="flex justify-center items-start gap-2.5 sm:gap-4 md:gap-6 px-3 -mt-1.5 relative z-10 shrink-0 h-[92px]"
        >
          {/* Ribbon 1: Notes (Antique Gold) */}
          <div className="ribbon-wrapper flex-1 max-w-[116px]">
            <button
              type="button"
              onClick={() => {
                Haptics.impactAsync('light');
                setActiveTab('notes');
              }}
              className={`ribbon-bookmark w-full flex flex-col items-center justify-start pb-4 px-1 cursor-pointer select-none ${activeTab === 'notes'
                ? 'active h-[86px] pt-5 text-[#FFF3D6]'
                : 'h-[72px] hover:h-[78px] pt-4 text-[#f4d093]/85 opacity-95'
                }`}
              style={{ backgroundColor: activeTab === 'notes' ? '#9E6E24' : '#734E18' }}
            >
              <StickyNoteIcon size={17} className="mb-1 shrink-0 drop-shadow" />
              <span className="font-crest font-bold text-[10px] sm:text-[11px] tracking-wider uppercase drop-shadow truncate max-w-full px-1">
                {t('notes.tabNotes')}
              </span>
            </button>
          </div>

          {/* Ribbon 2: Goals (Wax-Seal Burgundy) */}
          <div className="ribbon-wrapper flex-1 max-w-[116px]">
            <button
              type="button"
              onClick={() => {
                Haptics.impactAsync('light');
                setActiveTab('goals');
              }}
              className={`ribbon-bookmark w-full flex flex-col items-center justify-start pb-4 px-1 cursor-pointer select-none ${activeTab === 'goals'
                ? 'active h-[86px] pt-5 text-[#FFF3D6]'
                : 'h-[72px] hover:h-[78px] pt-4 text-[#f4d093]/85 opacity-95'
                }`}
              style={{ backgroundColor: activeTab === 'goals' ? '#9A3324' : '#6F2217' }}
            >
              <Target size={17} className="mb-1 shrink-0 drop-shadow" />
              <span className="font-crest font-bold text-[10px] sm:text-[11px] tracking-wider uppercase drop-shadow truncate max-w-full px-1">
                {t('goals.tabGoals')}
              </span>
            </button>
          </div>

          {/* Ribbon 3: Daily Tasks (Deep Emerald) */}
          <div className="ribbon-wrapper flex-1 max-w-[116px] relative">
            <button
              type="button"
              onClick={() => {
                Haptics.impactAsync('light');
                setActiveTab('tasks');
              }}
              className={`ribbon-bookmark w-full flex flex-col items-center justify-start pb-4 px-1 cursor-pointer select-none ${activeTab === 'tasks'
                ? 'active h-[86px] pt-5 text-[#FFF3D6]'
                : 'h-[72px] hover:h-[78px] pt-4 text-[#f4d093]/85 opacity-95'
                }`}
              style={{ backgroundColor: activeTab === 'tasks' ? '#1E5E44' : '#14412F' }}
            >
              <div className="relative mb-1">
                <CheckSquare size={17} className="shrink-0 drop-shadow" />
                {todayPendingCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#8C3123] border border-[#f4d093] text-[#FFF3D6] font-mono text-[9px] font-bold flex items-center justify-center shadow">
                    {todayPendingCount > 9 ? '9+' : todayPendingCount}
                  </span>
                )}
              </div>
              <span className="font-crest font-bold text-[10px] sm:text-[11px] tracking-wider uppercase drop-shadow truncate max-w-full px-1">
                {t('tasks.tabTasks')}
              </span>
            </button>
          </div>

          {/* Ribbon 4: Journal (Midnight Navy) */}
          <div className="ribbon-wrapper flex-1 max-w-[116px]">
            <button
              type="button"
              onClick={() => {
                Haptics.impactAsync('light');
                setActiveTab('journal');
              }}
              className={`ribbon-bookmark w-full flex flex-col items-center justify-start pb-4 px-1 cursor-pointer select-none ${activeTab === 'journal'
                ? 'active h-[86px] pt-5 text-[#FFF3D6]'
                : 'h-[72px] hover:h-[78px] pt-4 text-[#f4d093]/85 opacity-95'
                }`}
              style={{ backgroundColor: activeTab === 'journal' ? '#244672' : '#193152' }}
            >
              <BookOpen size={17} className="mb-1 shrink-0 drop-shadow" />
              <span className="font-crest font-bold text-[10px] sm:text-[11px] tracking-wider uppercase drop-shadow truncate max-w-full px-1">
                {t('journal.tabJournal')}
              </span>
            </button>
          </div>
        </nav>
      </main>

      {/* Bottom Sheet Modal Views */}
      <BottomSheet
        isOpen={bottomSheetView !== null}
        onClose={closeSheet}
        title={
          bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_NOTE ? (editingNoteId ? t('notes.edit') : t('notes.new')) :
            bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_GOAL ? t('goals.new') :
              bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.EDIT_GOAL ? t('goals.edit') :
                bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.DAILY_TASKS ? t('tasks.title') :
                  bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.SETTINGS ? t('app.settingsTitle') :
                    bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.BACKUP ? t('app.backup') :
                      bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.PRIVACY ? t('app.privacyTitle') :
                        selectedGoal?.title
        }
      >
        {/* SETTINGS VIEW */}
        {bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.SETTINGS && (
          <SettingsSheet
            appPin={appPin}
            onPinChange={setAppPin}
            onLockNow={handleLockNow}
            currentLang={currentLang}
            onLanguageChange={handleLanguageChange}
            onDataRestored={async () => {
              await loadGoals();
              await loadNotes();
              await loadJournal();
              await loadDailyTasks();
            }}
            onClose={closeSheet}
          />
        )}
        {/* NEW / EDIT NOTE VIEW */}
        {bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_NOTE && (
          <div className="space-y-4">
            {/* Rich Text Toolbar for Note (Shared centralized component) */}
            <RichTextToolbar
              fontFamily={newNoteFontFamily}
              onFontFamilyChange={setNewNoteFontFamily}
              fontSize={newNoteFontSize}
              onFontSizeChange={setNewNoteFontSize}
              onFormatApply={applyFormat}
              showAlignment={false}
              showFontSize={true}
            />

            {/* Note Rich ContentEditable Pad (Realistic Paper Surface) */}
            <div
              className="sticky-note-paper p-4 rounded-xl border border-black/15 min-h-[145px] max-h-[220px] overflow-y-auto no-scrollbar"
              style={{
                background: `linear-gradient(155deg, ${activeNewNoteTheme.bgLight} 0%, ${activeNewNoteTheme.bg} 58%, ${activeNewNoteTheme.bgDark} 100%)`,
              }}
            >
              <div
                ref={noteEditorRef}
                contentEditable
                onPaste={handlePastePlain}
                data-placeholder={t('notes.placeholder')}
                className={`relative z-10 w-full focus:outline-none leading-relaxed min-h-[120px] ${activeNewNoteTheme.isDark ? 'text-[#FAF4E6]' : 'text-[#2C1E16]'}`}
                style={{
                  fontFamily: getFontFamilyCSS(newNoteFontFamily),
                  fontSize: `${newNoteFontSize}px`,
                }}
              />
            </div>

            {/* Note Paper Background Colors (Clean wrapped grid, zero clipping) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider">
                  {t('notes.paperColor')}
                </label>
                <span className="text-[11px] text-[#d4b58a]/80 font-medium">
                  {t(activeNewNoteTheme.labelKey)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5 p-2.5 bg-[#231207]/70 rounded-2xl border border-[#b88a44]/25">
                {availableNoteThemes.map((theme) => {
                  const isSelected = newNoteColor === theme.id;
                  const themeLabel = t(theme.labelKey);
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        Haptics.impactAsync('light');
                        setNewNoteColor(theme.id);
                      }}
                      title={themeLabel}
                      aria-label={themeLabel}
                      className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center transition-all cursor-pointer ${isSelected
                        ? 'ring-2 ring-[#f4d093] ring-offset-2 ring-offset-[#231207] shadow-md'
                        : 'opacity-90 hover:opacity-100 border border-black/20'
                        }`}
                      style={{
                        background: `linear-gradient(145deg, ${theme.bgLight} 0%, ${theme.bg} 60%, ${theme.bgDark} 100%)`,
                      }}
                    >
                      {isSelected && (
                        <Check
                          size={16}
                          strokeWidth={3}
                          className={theme.isDark ? 'text-[#FAF4E6]' : 'text-[#2C1E16]'}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unified Note Options Card: Pin & Tag */}
            <div className="bg-[#231207]/70 p-3.5 rounded-2xl border border-[#b88a44]/25 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider flex items-center gap-1.5">
                  <Tag size={13} /> {t('notes.pinAndTag')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    Haptics.impactAsync('light');
                    setNewNotePinned((p) => !p);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-crest font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${newNotePinned
                      ? 'bg-[#5a3518] text-[#FFF3D6] border-[#d4a34b] shadow-sm'
                      : 'bg-black/25 text-[#d4b58a] border-[#b88a44]/25 hover:border-[#b88a44]/50'
                    }`}
                >
                  <Pin size={12} className={newNotePinned ? 'fill-[#f4d093]' : ''} />
                  <span>{newNotePinned ? t('notes.pinned') : t('notes.pin')}</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  t('notes.tagPersonal'),
                  t('notes.tagIdea'),
                  t('notes.tagImportant'),
                  t('notes.tagShopping'),
                  t('notes.tagWork'),
                ].map((tagOption) => {
                  const isSelected = newNoteTag === tagOption;
                  return (
                    <button
                      key={tagOption}
                      type="button"
                      onClick={() => {
                        Haptics.impactAsync('light');
                        setNewNoteTag(isSelected ? '' : tagOption);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${isSelected
                          ? 'bg-[#8C3123] text-[#FFF3D6] border-[#f4d093]/60 shadow-xs'
                          : 'bg-black/25 text-[#d4b58a]/85 border-[#b88a44]/20 hover:bg-[#361d0d]'
                        }`}
                    >
                      #{tagOption}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3">
              {editingNoteId && (
                <Button
                  variant="danger"
                  onClick={async () => {
                    const ok = await askConfirm({
                      title: t('notes.deleteNote'),
                      message: t('notes.deleteConfirm'),
                      confirmLabel: t('app.delete'),
                      danger: true,
                    });
                    if (ok) {
                      Haptics.impactAsync('heavy');
                      await removeNote(editingNoteId);
                      closeSheet();
                    }
                  }}
                  className="!w-auto px-5 shrink-0 flex items-center justify-center gap-2"
                  title={t('notes.deleteNote')}
                >
                  <Trash2 size={18} />
                  <span className="hidden sm:inline">{t('notes.deleteNote')}</span>
                </Button>
              )}
              <Button onClick={handleSaveNote} className="flex-1">
                {editingNoteId ? t('notes.update') : t('notes.paste')}
              </Button>
            </div>
          </div>
        )}

        {/* NEW GOAL VIEW (Unified with Goal Log Rich Text & Photo features) */}
        {bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_GOAL && (
          <div className="space-y-4">
            <input
              type="text"
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              placeholder={t('goals.whatIsGoal')}
              className="w-full bg-[#EFEBE1] text-[#2C1E16] p-4 rounded-2xl border-2 border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] transition-colors font-medium text-base shadow-inner"
            />

            <label className="flex items-center space-x-3.5 text-[#2C1E16] cursor-pointer bg-[#EFEBE1] p-4 rounded-2xl border-2 border-[#8B5A2B]/40">
              <input
                type="checkbox"
                checked={newGoalIsTimed}
                onChange={(e) => setNewGoalIsTimed(e.target.checked)}
                className="w-5 h-5 rounded border-[#D4C5B3] text-[#8C3123] focus:ring-[#8C3123] accent-[#8C3123]"
              />
              <span className="font-bold text-xs sm:text-sm uppercase tracking-widest">{t('goals.isTimed')}</span>
            </label>

            {newGoalIsTimed && (
              <div className="space-y-1.5">
                <p className="text-xs uppercase font-bold text-[#f4d093] ml-1">{t('goals.dateTime')}</p>
                <input
                  type="datetime-local"
                  value={newGoalEndDate}
                  onChange={(e) => setNewGoalEndDate(e.target.value)}
                  className="w-full bg-[#EFEBE1] text-[#2C1E16] p-4 rounded-2xl border-2 border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] transition-colors font-mono text-sm"
                />
              </div>
            )}

            {/* Unified Goal Options Card: Priority & Category */}
            <div className="bg-[#231207]/70 p-3.5 rounded-2xl border border-[#b88a44]/25 space-y-3">
              <div>
                <span className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Flag size={13} /> {t('goals.priority')}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'low', label: t('goals.priorityLow') },
                      { id: 'medium', label: t('goals.priorityMedium') },
                      { id: 'high', label: t('goals.priorityHigh') },
                    ] as const
                  ).map((p) => {
                    const isSelected = newGoalPriority === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          Haptics.impactAsync('light');
                          setNewGoalPriority(p.id);
                        }}
                        className={`py-2 rounded-xl text-xs font-crest font-bold border transition-all cursor-pointer ${isSelected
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
                <span className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-2">
                  {t('goals.category')}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'personal', label: t('goals.catPersonal') },
                      { id: 'health', label: t('goals.catHealth') },
                      { id: 'career', label: t('goals.catCareer') },
                      { id: 'finance', label: t('goals.catFinance') },
                      { id: 'learning', label: t('goals.catLearning') },
                    ] as const
                  ).map((cat) => {
                    const isSelected = newGoalCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          Haptics.impactAsync('light');
                          setNewGoalCategory(cat.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${isSelected
                            ? 'bg-[#5a3518] text-[#FFF3D6] border-[#d4a34b] shadow-xs'
                            : 'bg-black/25 text-[#d4b58a]/85 border-[#b88a44]/20 hover:bg-[#361d0d]'
                          }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Optional Initial Note & Photo (Matches Goal Update view) */}
            <div className="space-y-3 pt-1">
              <RichTextToolbar
                fontFamily={logFontFamily}
                onFontFamilyChange={setLogFontFamily}
                fontSize={logFontSize}
                onFontSizeChange={setLogFontSize}
                onFormatApply={applyFormat}
                showAlignment={false}
                showFontSize={true}
              />

              <div className="bg-[#FAF4E6] p-3.5 rounded-2xl border-2 border-[#8B5A2B]/40 min-h-[100px] max-h-[180px] overflow-y-auto no-scrollbar shadow-inner">
                <div
                  ref={logEditorRef}
                  contentEditable
                  onPaste={handlePastePlain}
                  data-placeholder={t('goals.howIsGoing')}
                  className="w-full focus:outline-none text-[#2C1E16] leading-relaxed min-h-[80px]"
                  style={{
                    fontFamily: getFontFamilyCSS(logFontFamily),
                    fontSize: `${logFontSize}px`,
                  }}
                />
              </div>

              {logImage && (
                <div className="relative bg-[#231206] p-2 rounded-2xl border border-[#b88a44]/50 flex items-center gap-3">
                  <img src={logImage} alt="Preview" className="w-16 h-16 object-cover rounded-xl border border-[#D4C5B3]" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#f4d093] uppercase tracking-wider">{t('goals.photoAdded')}</p>
                    <p className="text-[11px] text-[#D4C5B3]/80 truncate">{t('goals.photoAddedDesc')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLogImage(null)}
                    className="p-2 bg-[#8C3123] text-white rounded-xl hover:bg-red-700 transition-colors mr-1 cursor-pointer"
                    title={t('goals.photoRemove')}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={selectImage}
                  className={`px-4 py-3.5 border-2 rounded-xl flex items-center justify-center gap-2 font-bold uppercase text-xs tracking-widest transition-all cursor-pointer shrink-0 ${logImage ? 'bg-[#3B2818] text-[#f4d093] border-[#b88a44]' : 'bg-[#EFEBE1] border-[#8B5A2B]/40 text-[#2C1E16] hover:bg-[#D4C5B3]'}`}
                >
                  <ImageIcon size={17} /> {logImage ? t('goals.photoChange') : t('goals.photo')}
                </button>
                <Button onClick={handleCreateGoal} className="flex-1 !py-3.5">
                  {t('goals.start')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* EDIT GOAL VIEW */}
        {bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.EDIT_GOAL && (
          <div className="space-y-6">
            <input
              type="text"
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              placeholder={t('goals.whatIsGoal')}
              className="w-full bg-[#EFEBE1] text-[#2C1E16] p-5 rounded-2xl border-2 border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] transition-colors font-medium text-lg shadow-inner"
            />

            <label className="flex items-center space-x-4 text-[#2C1E16] cursor-pointer bg-[#EFEBE1] p-5 rounded-2xl border-2 border-[#8B5A2B]/40">
              <input
                type="checkbox"
                checked={newGoalIsTimed}
                onChange={(e) => setNewGoalIsTimed(e.target.checked)}
                className="w-6 h-6 rounded border-[#D4C5B3] text-[#8C3123] focus:ring-[#8C3123] accent-[#8C3123]"
              />
              <span className="font-bold text-sm uppercase tracking-widest">{t('goals.isTimed')}</span>
            </label>

            {newGoalIsTimed && (
              <div className="space-y-2">
                <p className="text-xs uppercase font-bold text-[#f4d093] ml-1">{t('goals.dateTime')}</p>
                <input
                  type="datetime-local"
                  value={newGoalEndDate}
                  onChange={(e) => setNewGoalEndDate(e.target.value)}
                  className="w-full bg-[#EFEBE1] text-[#2C1E16] p-5 rounded-2xl border-2 border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] transition-colors font-mono"
                />
              </div>
            )}

            {/* Unified Goal Options Card: Priority & Category */}
            <div className="bg-[#231207]/70 p-3.5 rounded-2xl border border-[#b88a44]/25 space-y-3">
              <div>
                <span className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Flag size={13} /> {t('goals.priority')}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'low', label: t('goals.priorityLow') },
                      { id: 'medium', label: t('goals.priorityMedium') },
                      { id: 'high', label: t('goals.priorityHigh') },
                    ] as const
                  ).map((p) => {
                    const isSelected = newGoalPriority === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          Haptics.impactAsync('light');
                          setNewGoalPriority(p.id);
                        }}
                        className={`py-2 rounded-xl text-xs font-crest font-bold border transition-all cursor-pointer ${isSelected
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
                <span className="text-xs font-crest font-bold text-[#f4d093] uppercase tracking-wider block mb-2">
                  {t('goals.category')}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'personal', label: t('goals.catPersonal') },
                      { id: 'health', label: t('goals.catHealth') },
                      { id: 'career', label: t('goals.catCareer') },
                      { id: 'finance', label: t('goals.catFinance') },
                      { id: 'learning', label: t('goals.catLearning') },
                    ] as const
                  ).map((cat) => {
                    const isSelected = newGoalCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          Haptics.impactAsync('light');
                          setNewGoalCategory(cat.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${isSelected
                            ? 'bg-[#5a3518] text-[#FFF3D6] border-[#d4a34b] shadow-xs'
                            : 'bg-black/25 text-[#d4b58a]/85 border-[#b88a44]/20 hover:bg-[#361d0d]'
                          }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <Button onClick={handleUpdateGoal} className="mt-4">{t('goals.saveChanges')}</Button>
          </div>
        )}

        {/* GOAL DETAILS VIEW */}
        {bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.GOAL_DETAILS && selectedGoal && (
          <div className="space-y-6 pb-6">
            <div className="flex justify-between items-center bg-[#2a1608] p-3 rounded-xl border border-[#b88a44]/30 mb-2">
              <button
                onClick={() => openEditGoalSheet(selectedGoal)}
                className="flex items-center gap-2 text-xs font-bold font-crest text-[#f4d093] hover:text-white px-3 py-1.5 rounded-lg bg-[#3B2818] border border-[#8B5A2B]"
              >
                <Edit3 size={16} /> {t('goals.edit')}
              </button>
              <button
                onClick={() => handleDeleteGoal(selectedGoal.id)}
                className="flex items-center gap-2 text-xs font-bold font-crest text-red-400 hover:text-red-300 px-3 py-1.5 rounded-lg bg-[#3B2818] border border-red-900/50"
              >
                <Trash2 size={16} /> {t('goals.delete')}
              </button>
            </div>

            {selectedGoal.status === 'completed' ? (
              <div className="space-y-6">
                <SuccessAlbum goal={selectedGoal} />
                <div className="pt-4 border-t border-[#8B5A2B]/40">
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      const ok = await askConfirm({
                        title: t('goals.reopen'),
                        message: t('goals.reopenConfirm'),
                        confirmLabel: t('goals.reopen'),
                      });
                      if (ok) {
                        Haptics.impactAsync('medium');
                        await reopenGoal(selectedGoal.id);
                        setSelectedGoal(prev => prev ? { ...prev, status: 'active' } : null);
                        setGoalLogActiveTab('new');
                      }
                    }}
                    className="flex items-center justify-center gap-2"
                  >
                    <RotateCcw size={18} />
                    {t('goals.reopen')}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Sub-Tabs for Goal Detail: New Log vs History */}
                <div className="flex gap-2 p-1 bg-[#231206] rounded-xl border border-[#8B5A2B]/40 mb-4">
                  <button
                    onClick={() => setGoalLogActiveTab('new')}
                    className={`flex-1 py-2 rounded-lg font-crest text-xs font-bold uppercase tracking-wider transition-all ${goalLogActiveTab === 'new' ? 'bg-[#5a3518] text-[#f4d093] border border-[#b88a44] shadow' : 'text-[#f4d093]/70 hover:text-[#f4d093]'}`}
                  >
                    {t('goals.tabNewLog')}
                  </button>
                  <button
                    onClick={() => setGoalLogActiveTab('history')}
                    className={`flex-1 py-2 rounded-lg font-crest text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${goalLogActiveTab === 'history' ? 'bg-[#5a3518] text-[#f4d093] border border-[#b88a44] shadow' : 'text-[#f4d093]/70 hover:text-[#f4d093]'}`}
                  >
                    {t('goals.tabHistory')}
                    {goalLogs[selectedGoal.id]?.length > 0 && (
                      <span className="bg-[#8C3123] text-white text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold">
                        {goalLogs[selectedGoal.id].length}
                      </span>
                    )}
                  </button>
                </div>

                {/* TAB 1: ADD NEW LOG */}
                {goalLogActiveTab === 'new' && (
                  <div className="space-y-4 animate-fade-in">
                    {/* Rich Text Toolbar for Goal Log (Shared centralized component) */}
                    <RichTextToolbar
                      fontFamily={logFontFamily}
                      onFontFamilyChange={setLogFontFamily}
                      fontSize={logFontSize}
                      onFontSizeChange={setLogFontSize}
                      onFormatApply={applyFormat}
                      showAlignment={false}
                      showFontSize={true}
                    />

                    {/* Goal Log ContentEditable Pad */}
                    <div className="bg-[#FAF4E6] p-4 rounded-2xl border-2 border-[#8B5A2B]/40 min-h-[120px] max-h-[200px] overflow-y-auto no-scrollbar shadow-inner">
                      <div
                        ref={logEditorRef}
                        contentEditable
                        onPaste={handlePastePlain}
                        data-placeholder={t('goals.howIsGoing')}
                        className="w-full focus:outline-none text-[#2C1E16] leading-relaxed min-h-[100px]"
                        style={{
                          fontFamily: getFontFamilyCSS(logFontFamily),
                          fontSize: `${logFontSize}px`,
                        }}
                      />
                    </div>

                    {/* Attached Photo Preview (Compact & Clean) */}
                    {logImage && (
                      <div className="relative bg-[#231206] p-2 rounded-2xl border border-[#b88a44]/50 flex items-center gap-3">
                        <img src={logImage} alt="Preview" className="w-20 h-20 object-cover rounded-xl border border-[#D4C5B3]" />
                        <div className="flex-1">
                          <p className="text-xs font-bold text-[#f4d093] uppercase tracking-wider">{t('goals.photoAdded')}</p>
                          <p className="text-[11px] text-[#D4C5B3]/80">{t('goals.photoAddedDesc')}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setLogImage(null)}
                          className="p-2 bg-[#8C3123] text-white rounded-xl hover:bg-red-700 transition-colors mr-1"
                          title={t('goals.photoRemove')}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}

                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={selectImage}
                        className={`flex-1 py-3.5 border-2 rounded-xl flex items-center justify-center gap-2 font-bold uppercase text-xs tracking-widest transition-all ${logImage ? 'bg-[#3B2818] text-[#f4d093] border-[#b88a44]' : 'bg-[#EFEBE1] border-[#8B5A2B]/40 text-[#2C1E16] hover:bg-[#D4C5B3]'}`}
                      >
                        <ImageIcon size={18} /> {logImage ? t('goals.photoChange') : t('goals.photo')}
                      </button>
                      <button
                        type="button"
                        onClick={handleAddLog}
                        className="flex-[2] py-3.5 bg-[#2C1E16] text-[#f4d093] border border-[#b88a44] rounded-xl font-crest font-bold uppercase text-xs tracking-widest shadow-xl hover:scale-[1.02] active:scale-95 transition-transform"
                      >
                        {t('goals.save')}
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 2: HISTORY LOGS */}
                {goalLogActiveTab === 'history' && (
                  <div className="space-y-4 animate-fade-in max-h-96 overflow-y-auto no-scrollbar pr-1">
                    {(!goalLogs[selectedGoal.id] || goalLogs[selectedGoal.id].length === 0) ? (
                      <div className="text-center py-12 text-[#f4d093]/70 font-crest text-sm">
                        {t('goals.noLogsYet')}
                      </div>
                    ) : (
                      goalLogs[selectedGoal.id].map(log => (
                        <div key={log.id} className="bg-[#EFEBE1] p-4 rounded-xl border border-[#D4C5B3] shadow-md relative group">
                          <div
                            className="text-[#2C1E16] whitespace-pre-wrap leading-relaxed"
                            style={{
                              fontFamily: getFontFamilyCSS(log.font_family),
                              fontSize: `${log.font_size || 20}px`,
                              fontWeight: log.is_bold ? 'bold' : 'normal',
                              fontStyle: log.is_italic ? 'italic' : 'normal'
                            }}
                            dangerouslySetInnerHTML={{ __html: log.content }}
                          />
                          {log.image_uri && <img src={log.image_uri} alt="log" className="mt-2 rounded-lg max-h-48 object-cover border border-[#D4C5B3]" />}
                          <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#D4C5B3]">
                            <span className="text-[11px] text-[#7A5C43] font-mono">{new Date(log.created_at).toLocaleString()}</span>
                            <button
                              onClick={async () => {
                                const ok = await askConfirm({
                                  title: t('goals.deleteLog'),
                                  message: t('goals.deleteLogConfirm'),
                                  confirmLabel: t('app.delete'),
                                  danger: true,
                                });
                                if (ok) {
                                  deleteGoalLog(selectedGoal.id, log.id);
                                }
                              }}
                              className="text-[#8C3123] hover:text-red-700 p-1 flex items-center gap-1 text-xs font-bold cursor-pointer"
                              title={t('goals.deleteLog')}
                            >
                              <Trash2 size={15} /> {t('app.delete')}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                <div className="pt-4 border-t border-[#8B5A2B]/40 mt-4">
                  <Button
                    variant="danger"
                    onClick={() => handleCompleteGoal(selectedGoal)}
                    className="flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={20} />
                    {t('goals.complete')}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {/* DAILY TASKS VIEW */}
        {bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.DAILY_TASKS && (
          <DailyTasksSheet onClose={closeSheet} />
        )}

      </BottomSheet>

      {/* Unified Themed Toasts & Confirm Dialogs */}
      <FeedbackOverlay />

    </div>
  );
};
