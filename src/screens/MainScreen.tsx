import React, { useEffect, useState, useRef } from 'react';
import { useGoalStore } from '../store/useGoalStore';
import { useNoteStore } from '../store/useNoteStore';
import { useJournalStore } from '../store/useJournalStore';
import { GoalCard } from '../components/timeline/GoalCard';
import { StickyNote } from '../components/ui/StickyNote';
import { BottomSheet } from '../components/ui/BottomSheet';
import { Button } from '../components/ui/Button';
import { DailyTasksSheet } from '../components/tasks/DailyTasksSheet';
import { JournalSheet } from '../components/ui/JournalSheet';
import { SuccessAlbum } from '../components/timeline/SuccessAlbum';
import { CONSTANTS } from '../store/constants';
import { Plus, CheckCircle, Image as ImageIcon, Flame, Shield, Book, X, Search, Database, Download, Upload, Trash2, Edit3, Settings, Lock, KeyRound, Check, FileText, Sparkles, Globe, Cloud, LogIn, LogOut, RefreshCw, CheckSquare } from 'lucide-react';
import { Haptics } from '../utils/haptics';
import { Goal } from '../db/schema';
import { pickImage } from '../utils/fileSystem';
import { t, setLocale, getLocale, AVAILABLE_LANGUAGES } from '../locales';
import { RichTextToolbar } from '../components/ui/RichTextToolbar';
import { getFontFamilyCSS } from '../constants/typography';
import confetti from 'canvas-confetti';
import { requestNotificationPermission } from '../utils/notifications';
import { exportAllData, importAllData } from '../db/queries';
import { AppLockScreen } from '../components/ui/AppLockScreen';
import { useAuthStore } from '../store/useAuthStore';
import { insertPlainTextAtCursor, sanitizeNoteContent } from '../utils/sanitizeText';
import { useDailyTaskStore, getTodayString } from '../store/useDailyTaskStore';

export const MainScreen: React.FC = () => {
  const { goals, goalLogs, completedGoalsCount, loadGoals, createGoal, updateGoal, deleteGoal, completeGoal, loadLogsForGoal, addLogToGoal, deleteGoalLog } = useGoalStore();
  const { notes, loadNotes, createNote, updateNote } = useNoteStore();
  const { loadJournal } = useJournalStore();
  const { tasks: dailyTasks, logs: dailyLogs, loadTasks: loadDailyTasks, isTaskScheduledForDate, isTaskCompletedOnDate } = useDailyTaskStore();

  const [activeTab, setActiveTab] = useState<'notes' | 'goals'>('notes');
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
  const [showNoteColorPicker, setShowNoteColorPicker] = useState(false);
  const [showNoteHighlighterPicker, setShowNoteHighlighterPicker] = useState(false);
  
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalIsTimed, setNewGoalIsTimed] = useState(false);
  const [newGoalEndDate, setNewGoalEndDate] = useState('');
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);

  const [logContent, setLogContent] = useState('');
  const [logImage, setLogImage] = useState<string | null>(null);
  const [logFontFamily, setLogFontFamily] = useState('handwriting');
  const [logFontSize, setLogFontSize] = useState(20);
  const [showLogColorPicker, setShowLogColorPicker] = useState(false);
  const [showLogHighlighterPicker, setShowLogHighlighterPicker] = useState(false);

  const [goalLogActiveTab, setGoalLogActiveTab] = useState<'new' | 'history'>('new');

  const [motivationMessage, setMotivationMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // App Lock (PIN) States
  const [appPin, setAppPin] = useState<string>(() => localStorage.getItem('crest_app_pin') || '');
  const [isLocked, setIsLocked] = useState<boolean>(() => !!localStorage.getItem('crest_app_pin'));
  const [settingsTab, setSettingsTab] = useState<'general' | 'cloud' | 'language' | 'security' | 'backup' | 'privacy'>('general');
  const [currentLang, setCurrentLang] = useState<string>(() => getLocale());
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Firebase Auth & Cloud Sync Store
  const { user, isSyncing, lastSyncedAt, initAuth, signInWithGoogle, signOut, syncToCloud, syncFromCloud } = useAuthStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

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
    openSheet(CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_NOTE);
  };

  const openEditGoalSheet = (goal: Goal) => {
    setEditingGoalId(goal.id);
    setNewGoalTitle(goal.title);
    setNewGoalIsTimed(goal.is_timed);
    setNewGoalEndDate(goal.end_date ? new Date(goal.end_date).toISOString().slice(0, 16) : '');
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
    setNewGoalTitle('');
    setNewGoalIsTimed(false);
    setNewGoalEndDate('');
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
          is_italic: false
        });
      } else {
        await createNote(content, newNoteColor, newNoteFontFamily, newNoteFontSize, false, false);
      }
      closeSheet();
    }
  };

  const handleCreateGoal = async () => {
    if (newGoalTitle.trim()) {
      const endDate = newGoalIsTimed && newGoalEndDate ? new Date(newGoalEndDate).toISOString() : undefined;
      await createGoal(newGoalTitle, newGoalIsTimed, endDate);
      closeSheet();
    }
  };

  const handleUpdateGoal = async () => {
    if (editingGoalId && newGoalTitle.trim()) {
      const endDate = newGoalIsTimed && newGoalEndDate ? new Date(newGoalEndDate).toISOString() : null;
      await updateGoal(editingGoalId, {
        title: newGoalTitle,
        is_timed: newGoalIsTimed,
        end_date: endDate
      });
      if (selectedGoal && selectedGoal.id === editingGoalId) {
        setSelectedGoal(prev => prev ? { ...prev, title: newGoalTitle, is_timed: newGoalIsTimed, end_date: endDate } : null);
      }
      closeSheet();
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    if (confirm(t('goals.deleteConfirm'))) {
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

  // Backup & Restore
  const handleExportData = async () => {
    const data = await exportAllData();
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crest_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (confirm(t('app.restoreConfirm'))) {
        await importAllData(data);
        await loadGoals();
        await loadNotes();
        await loadJournal();
        alert(t('app.restoreSuccess'));
        closeSheet();
      }
    } catch (err) {
      alert(t('app.restoreError'));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSetPin = () => {
    if (newPinInput.length !== 4 || !/^\d{4}$/.test(newPinInput)) {
      setPinError(t('app.pinDigitsReq'));
      return;
    }
    if (newPinInput !== confirmPinInput) {
      setPinError(t('app.pinMatchErr'));
      return;
    }
    localStorage.setItem('crest_app_pin', newPinInput);
    setAppPin(newPinInput);
    setNewPinInput('');
    setConfirmPinInput('');
    setPinError('');
    Haptics.notificationAsync('success');
    alert(t('app.pinSetSuccess'));
  };

  const handleRemovePin = () => {
    if (confirm(t('app.pinRemovePrompt'))) {
      localStorage.removeItem('crest_app_pin');
      setAppPin('');
      setNewPinInput('');
      setConfirmPinInput('');
      setPinError('');
      Haptics.notificationAsync('success');
      alert(t('app.pinRemovedSuccess'));
    }
  };

  const handleLockNow = () => {
    if (!appPin) {
      alert(t('app.pinNeedSet'));
      return;
    }
    closeSheet();
    Haptics.impactAsync('heavy');
    setIsLocked(true);
  };

  const [goalFilter, setGoalFilter] = useState<'all_active' | 'timed' | 'completed'>('all_active');

  // Filtered notes & goals by search query and pills (Memoized for smooth 60fps rendering)
  const filteredNotes = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return notes;
    return notes.filter(n => n.content.toLowerCase().includes(q));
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

  // Determine available note colors based on rewards
  const baseColors = React.useMemo(() => {
    const colors = ['yellow', 'blue', 'green', 'white', 'pink'];
    if (completedGoalsCount >= 3) colors.push('leather');
    if (completedGoalsCount >= 10) colors.push('gold');
    return colors;
  }, [completedGoalsCount]);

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
      <header className="flex justify-between items-center p-4 md:p-6 shrink-0 z-20">
        <div className="flex items-center gap-2 md:gap-3">
          <h1 className="text-3xl md:text-5xl gold-gradient-text font-bold tracking-widest shrink-0">CREST</h1>
          <Shield size={24} className="text-[#f4d093] fill-[#4a2d18] drop-shadow-md shrink-0" />
        </div>
        
        <div className="flex gap-2 md:gap-3 items-center">
          <button 
            onClick={() => {
              setSettingsTab('general');
              setPinError('');
              setNewPinInput('');
              setConfirmPinInput('');
              openSheet(CONSTANTS.BOTTOM_SHEET_VIEWS.SETTINGS);
            }}
            title={t('app.settings')}
            className="brass-btn w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full active:scale-95 transition-transform shrink-0"
          >
            <Settings size={20} className="text-[#f4d093]" />
          </button>
          <button 
            onClick={() => useJournalStore.getState().setIsOpen(true)}
            title={t('journal.title')}
            className="brass-btn w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full active:scale-95 transition-transform shrink-0"
          >
            <Book size={20} className="text-[#f4d093]" />
          </button>
          <button 
            onClick={() => openSheet(CONSTANTS.BOTTOM_SHEET_VIEWS.DAILY_TASKS)}
            title={t('tasks.title')}
            className="brass-btn w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full active:scale-95 transition-transform shrink-0 relative"
          >
            <CheckSquare size={20} className="text-[#f4d093]" />
            {todayPendingCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-gradient-to-br from-[#8C3123] to-[#45120a] border border-[#f4d093] text-[#f4d093] font-mono text-[10px] font-bold flex items-center justify-center shadow-md animate-pulse">
                {todayPendingCount > 9 ? '9+' : todayPendingCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Tabs & Parchment Board */}
      <main className="flex-1 flex flex-col px-2 md:px-4 pb-4 md:pb-6 overflow-hidden relative z-10 w-full">
        
        {/* Tabs */}
        <div className="flex px-2 md:px-4 gap-1 md:gap-2 shrink-0 z-20 w-full">
          <button 
            onClick={() => setActiveTab('notes')}
            className={`leather-tab rounded-t-xl px-4 md:px-8 py-2 md:py-3 flex-1 ${activeTab === 'notes' ? 'active' : 'opacity-80 hover:opacity-100'}`}
          >
            <div className="tab-stitch"></div>
            <div className="rivet top-2 left-2 scale-75 md:scale-100"></div>
            <div className="rivet top-2 right-2 scale-75 md:scale-100"></div>
            <span className="gold-gradient-text text-sm md:text-xl font-bold tracking-widest drop-shadow-md whitespace-nowrap">{t('notes.tabNotes')}</span>
          </button>
          <button 
            onClick={() => setActiveTab('goals')}
            className={`leather-tab rounded-t-xl px-4 md:px-8 py-2 md:py-3 flex-1 ${activeTab === 'goals' ? 'active' : 'opacity-80 hover:opacity-100'}`}
          >
            <div className="tab-stitch"></div>
            <div className="rivet top-2 left-2 scale-75 md:scale-100"></div>
            <div className="rivet top-2 right-2 scale-75 md:scale-100"></div>
            <span className="gold-gradient-text text-sm md:text-xl font-bold tracking-widest drop-shadow-md whitespace-nowrap">{t('goals.tabGoals')}</span>
          </button>
        </div>

        {/* Parchment Box (Scrollable Content Container - ALL CORNERS ROUNDED) */}
        <div className="bg-parchment flex-1 rounded-2xl relative overflow-y-auto z-10 no-scrollbar shadow-2xl p-3 md:p-6 w-full flex flex-col border-2 border-[#8B5A2B]/40">
          {/* Corner Rivets */}
          <div className="rivet top-2 left-2 md:top-4 md:left-4 scale-75 md:scale-100"></div>
          <div className="rivet top-2 right-2 md:top-4 md:right-4 scale-75 md:scale-100"></div>
          <div className="rivet bottom-2 left-2 md:bottom-4 md:left-4 scale-75 md:scale-100"></div>
          <div className="rivet bottom-2 right-2 md:bottom-4 md:right-4 scale-75 md:scale-100"></div>

          {/* Search Bar */}
          <div className="relative mb-3 px-1 max-w-xl mx-auto w-full shrink-0 z-20">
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

          {/* GOALS FILTER PILLS (Only shown on goals tab) */}
          {activeTab === 'goals' && (
            <div className="flex gap-2 mb-3 max-w-xl mx-auto w-full overflow-x-auto no-scrollbar pb-1 px-1">
              <button
                onClick={() => setGoalFilter('all_active')}
                className={`py-2 px-4 rounded-xl font-crest text-xs font-bold whitespace-nowrap transition-all border ${goalFilter === 'all_active' ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-md ring-1 ring-[#b88a44]/50' : 'bg-[#E2CEAB] text-[#3B2818] border-[#8B5A2B]/50 hover:bg-[#FAF4E6] shadow-sm'}`}
              >
                🔥 {t('goals.filterActive')} ({activeGoals.length})
              </button>
              <button
                onClick={() => setGoalFilter('timed')}
                className={`py-2 px-4 rounded-xl font-crest text-xs font-bold whitespace-nowrap transition-all border ${goalFilter === 'timed' ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-md ring-1 ring-[#b88a44]/50' : 'bg-[#E2CEAB] text-[#3B2818] border-[#8B5A2B]/50 hover:bg-[#FAF4E6] shadow-sm'}`}
              >
                ⏳ {t('goals.filterTimed')} ({activeGoals.filter(g => g.is_timed).length})
              </button>
              <button
                onClick={() => setGoalFilter('completed')}
                className={`py-2 px-4 rounded-xl font-crest text-xs font-bold whitespace-nowrap transition-all border ${goalFilter === 'completed' ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-md ring-1 ring-[#b88a44]/50' : 'bg-[#E2CEAB] text-[#3B2818] border-[#8B5A2B]/50 hover:bg-[#FAF4E6] shadow-sm'}`}
              >
                🏆 {t('goals.filterCompleted')} ({completedGoals.length})
              </button>
            </div>
          )}

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {activeTab === 'notes' ? (
               <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 pt-2 pb-32 px-2 md:px-6 justify-items-center">
                 {filteredNotes.length === 0 ? (
                   <p className="col-span-full text-[#8B5A2B] text-lg md:text-xl font-handwriting mt-10 opacity-70 text-center px-4">
                     {searchQuery ? t('notes.noSearchMatch') : t('notes.noNotesMessage')}
                   </p>
                 ) : (
                   filteredNotes.map(note => <StickyNote key={note.id} note={note} onClick={() => openEditNoteSheet(note)} />)
                 )}
               </div>
            ) : (
               <div className="space-y-3 pt-1 pb-24 max-w-xl mx-auto w-full px-1">
                 {displayedGoals.length === 0 ? (
                   <div className="text-center py-14 px-4 bg-[#FAF4E6]/50 rounded-2xl border border-dashed border-[#8B5A2B]/40 mt-4">
                     <p className="text-[#8B5A2B] text-xl font-handwriting">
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
            )}
          </div>
        </div>
      </main>

      {/* Floating Add Plus Button (Hidden when any modal/sheet is open) */}
      {bottomSheetView === null && (
        <button 
          onClick={() => { 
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
          className="brass-btn w-14 h-14 md:w-16 md:h-16 flex items-center justify-center rounded-full active:scale-95 transition-transform"
          style={{ position: "fixed", bottom: "24px", right: "24px", zIndex: 40 }}
          title={t('notes.addNew')}
        >
          <Plus size={32} className="text-[#f4d093] drop-shadow-md" strokeWidth={3} />
        </button>
      )}

      {/* Journal Component */}
      <JournalSheet />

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
          <div className="space-y-5 py-1 text-[#2C1E16]">
            {/* Settings Tab Selector */}
            <div className="flex bg-[#231206] p-1 rounded-xl border border-[#8B5A2B]/40 gap-1 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => { Haptics.impactAsync('light'); setSettingsTab('general'); }}
                className={`flex-1 py-2 px-3 rounded-lg font-crest text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center gap-1.5 ${settingsTab === 'general' ? 'bg-[#5a3518] text-[#f4d093] border border-[#b88a44] shadow' : 'text-[#f4d093]/70 hover:text-[#f4d093]'}`}
              >
                <Sparkles size={14} /> {t('app.general')}
              </button>
              <button
                type="button"
                onClick={() => { Haptics.impactAsync('light'); setSettingsTab('cloud'); }}
                className={`flex-1 py-2 px-3 rounded-lg font-crest text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center gap-1.5 ${settingsTab === 'cloud' ? 'bg-[#5a3518] text-[#f4d093] border border-[#b88a44] shadow' : 'text-[#f4d093]/70 hover:text-[#f4d093]'}`}
              >
                <Cloud size={14} /> {t('app.cloudSync')}
              </button>
              <button
                type="button"
                onClick={() => { Haptics.impactAsync('light'); setSettingsTab('language'); }}
                className={`flex-1 py-2 px-3 rounded-lg font-crest text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center gap-1.5 ${settingsTab === 'language' ? 'bg-[#5a3518] text-[#f4d093] border border-[#b88a44] shadow' : 'text-[#f4d093]/70 hover:text-[#f4d093]'}`}
              >
                <Globe size={14} /> {t('app.language')}
              </button>
              <button
                type="button"
                onClick={() => { Haptics.impactAsync('light'); setSettingsTab('security'); }}
                className={`flex-1 py-2 px-3 rounded-lg font-crest text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center gap-1.5 ${settingsTab === 'security' ? 'bg-[#5a3518] text-[#f4d093] border border-[#b88a44] shadow' : 'text-[#f4d093]/70 hover:text-[#f4d093]'}`}
              >
                <Lock size={14} /> {t('app.security')}
              </button>
              <button
                type="button"
                onClick={() => { Haptics.impactAsync('light'); setSettingsTab('backup'); }}
                className={`flex-1 py-2 px-3 rounded-lg font-crest text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center gap-1.5 ${settingsTab === 'backup' ? 'bg-[#5a3518] text-[#f4d093] border border-[#b88a44] shadow' : 'text-[#f4d093]/70 hover:text-[#f4d093]'}`}
              >
                <Database size={14} /> {t('app.backup')}
              </button>
              <button
                type="button"
                onClick={() => { Haptics.impactAsync('light'); setSettingsTab('privacy'); }}
                className={`flex-1 py-2 px-3 rounded-lg font-crest text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center gap-1.5 ${settingsTab === 'privacy' ? 'bg-[#5a3518] text-[#f4d093] border border-[#b88a44] shadow' : 'text-[#f4d093]/70 hover:text-[#f4d093]'}`}
              >
                <Shield size={14} /> {t('app.privacy')}
              </button>
            </div>

            {/* TAB 1: GENERAL */}
            {settingsTab === 'general' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-3 shadow-inner">
                  <div className="flex items-center justify-between pb-2 border-b border-[#8B5A2B]/20">
                    <div className="flex items-center gap-2">
                      <Shield size={18} className="text-[#8C3123]" />
                      <span className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18]">{t('app.appStateTitle')}</span>
                    </div>
                    <span className="text-xs bg-[#2C1E16] text-[#f4d093] px-2.5 py-0.5 rounded-full font-mono font-bold">{t('app.appStateOffline')}</span>
                  </div>
                  <p className="text-xs text-[#5A381E] leading-relaxed">
                    {t('app.appStateDesc')}
                  </p>
                </div>

                {/* Quick Action Cards in General */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSettingsTab('cloud')}
                    className="p-3.5 bg-[#FAF4E6] hover:bg-[#F4ECD8] rounded-2xl border border-[#8B5A2B]/40 flex items-center gap-3 text-left transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#2C1E16] text-[#f4d093] flex items-center justify-center shrink-0">
                      <Cloud size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-crest font-bold text-xs text-[#3B2818] uppercase tracking-wider truncate">{t('app.cloudSync')}</h4>
                      <p className="text-[11px] text-[#7A5C43] truncate">{user ? (user.displayName || user.email) : t('app.notConnected')}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsTab('language')}
                    className="p-3.5 bg-[#FAF4E6] hover:bg-[#F4ECD8] rounded-2xl border border-[#8B5A2B]/40 flex items-center gap-3 text-left transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#2C1E16] text-[#f4d093] flex items-center justify-center shrink-0">
                      <Globe size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-crest font-bold text-xs text-[#3B2818] uppercase tracking-wider truncate">{t('app.language')}</h4>
                      <p className="text-[11px] text-[#7A5C43] truncate">{AVAILABLE_LANGUAGES.find(l => l.code === currentLang)?.flag} {AVAILABLE_LANGUAGES.find(l => l.code === currentLang)?.name}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsTab('security')}
                    className="p-3.5 bg-[#FAF4E6] hover:bg-[#F4ECD8] rounded-2xl border border-[#8B5A2B]/40 flex items-center gap-3 text-left transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#2C1E16] text-[#f4d093] flex items-center justify-center shrink-0">
                      <Lock size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-crest font-bold text-xs text-[#3B2818] uppercase tracking-wider truncate">{t('app.appLock')}</h4>
                      <p className="text-[11px] text-[#7A5C43] truncate">{appPin ? t('app.activePill') : '-'}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsTab('backup')}
                    className="p-3.5 bg-[#FAF4E6] hover:bg-[#F4ECD8] rounded-2xl border border-[#8B5A2B]/40 flex items-center gap-3 text-left transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#2C1E16] text-[#f4d093] flex items-center justify-center shrink-0">
                      <Database size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-crest font-bold text-xs text-[#3B2818] uppercase tracking-wider truncate">{t('app.backup')}</h4>
                      <p className="text-[11px] text-[#7A5C43] truncate">JSON</p>
                    </div>
                  </button>
                </div>

                {appPin && (
                  <Button variant="secondary" onClick={handleLockNow} className="flex items-center justify-center gap-2 !py-3">
                    <Lock size={16} /> {t('app.lockNow')}
                  </Button>
                )}
              </div>
            )}

            {/* TAB: CLOUD SYNC & AUTH */}
            {settingsTab === 'cloud' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-2 shadow-inner">
                  <div className="flex items-center justify-between pb-2 border-b border-[#8B5A2B]/20">
                    <div className="flex items-center gap-2">
                      <Cloud size={18} className="text-[#8C3123]" />
                      <span className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18]">{t('app.cloudStatus')}</span>
                    </div>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-crest font-bold ${user ? 'bg-[#1B4332] text-white' : 'bg-[#8C3123]/20 text-[#8C3123]'}`}>
                      {user ? t('app.connected') : t('app.notConnected')}
                    </span>
                  </div>
                  <p className="text-xs text-[#5A381E] leading-relaxed">
                    {t('app.cloudSyncDesc')}
                  </p>
                </div>

                {user ? (
                  <div className="space-y-4">
                    {/* User Profile Card */}
                    <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 flex items-center gap-3.5 shadow-sm">
                      {user.photoURL ? (
                        <img src={user.photoURL} alt="Avatar" className="w-12 h-12 rounded-full border-2 border-[#b88a44] shadow-md object-cover" />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-[#3B2818] text-[#f4d093] flex items-center justify-center font-crest font-bold text-lg border-2 border-[#b88a44]">
                          {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] text-[#7A5C43] font-bold uppercase tracking-wider">{t('app.signedInAs')}</p>
                        <h4 className="font-crest font-bold text-sm text-[#3B2818] truncate">{user.displayName || 'Google Kullanıcısı'}</h4>
                        <p className="text-xs text-[#5A381E] truncate">{user.email}</p>
                      </div>
                    </div>

                    {lastSyncedAt && (
                      <div className="p-3 bg-[#FAF4E6]/70 rounded-xl border border-[#8B5A2B]/30 flex items-center justify-between text-xs">
                        <span className="text-[#7A5C43] font-semibold">{t('app.lastSynced')}:</span>
                        <span className="font-mono text-[#3B2818] font-bold">{new Date(lastSyncedAt).toLocaleString()}</span>
                      </div>
                    )}

                    <div className="space-y-2.5 pt-1">
                      <Button
                        onClick={async () => {
                          Haptics.impactAsync('medium');
                          const ok = await syncToCloud();
                          if (ok) {
                            await loadGoals();
                            await loadNotes();
                            await loadJournal();
                            Haptics.notificationAsync('success');
                            alert(t('app.syncSuccess'));
                          } else {
                            Haptics.notificationAsync('error');
                            alert(t('app.syncError'));
                          }
                        }}
                        disabled={isSyncing}
                        className="flex items-center justify-center gap-2 !py-3.5"
                      >
                        <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} />
                        {isSyncing ? t('app.syncing') : t('app.syncNow')}
                      </Button>

                      <Button
                        variant="secondary"
                        onClick={async () => {
                          if (confirm(t('app.restoreConfirm'))) {
                            Haptics.impactAsync('medium');
                            const ok = await syncFromCloud();
                            if (ok) {
                              await loadGoals();
                              await loadNotes();
                              await loadJournal();
                              Haptics.notificationAsync('success');
                              alert(t('app.syncFetchSuccess'));
                            } else {
                              Haptics.notificationAsync('error');
                              alert(t('app.syncError'));
                            }
                          }
                        }}
                        disabled={isSyncing}
                        className="flex items-center justify-center gap-2 !py-3"
                      >
                        <Download size={18} />
                        {t('app.restoreFromCloud')}
                      </Button>

                      <button
                        type="button"
                        onClick={async () => {
                          if (confirm(t('app.signOut') + '?')) {
                            Haptics.impactAsync('medium');
                            await signOut();
                          }
                        }}
                        className="w-full py-2.5 text-xs text-[#8C3123] hover:text-red-700 font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <LogOut size={16} /> {t('app.signOut')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 pt-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          Haptics.impactAsync('medium');
                          await signInWithGoogle();
                          await loadGoals();
                          await loadNotes();
                          await loadJournal();
                          Haptics.notificationAsync('success');
                        } catch (e: any) {
                          Haptics.notificationAsync('error');
                          alert('Giriş başarısız: ' + (e?.message || 'Bilinmeyen hata'));
                        }
                      }}
                      className="w-full bg-white hover:bg-gray-50 text-gray-800 font-bold py-3.5 px-4 rounded-xl border border-gray-300 shadow-md flex items-center justify-center gap-3 transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                      <span className="text-sm font-semibold">{t('app.signInWithGoogle')}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB: LANGUAGE */}
            {settingsTab === 'language' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-2 shadow-inner">
                  <div className="flex items-center gap-2 pb-1 border-b border-[#8B5A2B]/20">
                    <Globe size={18} className="text-[#8C3123]" />
                    <span className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18]">{t('app.language')}</span>
                  </div>
                  <p className="text-xs text-[#5A381E] leading-relaxed">
                    {t('app.languageDesc')}
                  </p>
                </div>

                {/* 11 Languages Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto no-scrollbar p-1">
                  {AVAILABLE_LANGUAGES.map((lang) => {
                    const isSelected = currentLang === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleLanguageChange(lang.code)}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-all text-left ${
                          isSelected
                            ? 'bg-[#3B2818] text-[#f4d093] border-[#b88a44] shadow-md ring-1 ring-[#b88a44]'
                            : 'bg-[#FAF4E6] text-[#2C1E16] border-[#8B5A2B]/40 hover:bg-[#F4ECD8] shadow-sm'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xl shrink-0">{lang.flag}</span>
                          <div className="min-w-0">
                            <p className="font-bold text-xs truncate">{lang.name}</p>
                            <p className={`text-[10px] uppercase font-mono ${isSelected ? 'text-[#d4b58a]' : 'text-[#7A5C43]'}`}>{lang.code}</p>
                          </div>
                        </div>
                        {isSelected && <Check size={16} className="text-[#f4d093] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: SECURITY (APP LOCK) */}
            {settingsTab === 'security' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-4 shadow-inner">
                  <div className="flex items-center justify-between pb-2 border-b border-[#8B5A2B]/20">
                    <div className="flex items-center gap-2">
                      <KeyRound size={18} className="text-[#8C3123]" />
                      <span className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18]">{t('app.appLock')}</span>
                    </div>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-crest font-bold ${appPin ? 'bg-[#1B4332] text-white' : 'bg-[#8C3123]/20 text-[#8C3123]'}`}>
                      {appPin ? t('app.activePill') : '-'}
                    </span>
                  </div>

                  <p className="text-xs text-[#5A381E] leading-relaxed">
                    {t('app.appLockDesc')}
                  </p>

                  {appPin ? (
                    <div className="space-y-3 pt-2">
                      <div className="p-3 bg-[#EAE0CA] rounded-xl border border-[#8B5A2B]/30 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Check size={16} className="text-[#1B4332]" />
                          <span className="text-xs font-bold text-[#3B2818]">{t('app.pinActive')}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemovePin}
                          className="text-xs font-bold text-[#8C3123] hover:text-red-700 uppercase tracking-wider underline cursor-pointer"
                        >
                          {t('app.removePin')}
                        </button>
                      </div>

                      <div className="pt-2">
                        <Button onClick={handleLockNow} className="flex items-center justify-center gap-2 !py-3.5">
                          <Lock size={18} /> {t('app.lockNow')}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div>
                        <label className="text-xs font-bold text-[#4A2D18] uppercase tracking-wider block mb-1">
                          {t('app.newPinLabel')}
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={newPinInput}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                            setNewPinInput(val);
                            setPinError('');
                          }}
                          placeholder="••••"
                          className="w-full bg-[#EFEBE1] text-[#2C1E16] text-center tracking-[1em] text-xl font-mono p-3 rounded-xl border-2 border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] shadow-inner"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-[#4A2D18] uppercase tracking-wider block mb-1">
                          {t('app.confirmPinLabel')}
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={confirmPinInput}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                            setConfirmPinInput(val);
                            setPinError('');
                          }}
                          placeholder="••••"
                          className="w-full bg-[#EFEBE1] text-[#2C1E16] text-center tracking-[1em] text-xl font-mono p-3 rounded-xl border-2 border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] shadow-inner"
                        />
                      </div>

                      {pinError && (
                        <p className="text-xs text-[#8C3123] font-bold text-center animate-pulse">
                          {pinError}
                        </p>
                      )}

                      <Button onClick={handleSetPin} className="!py-3.5 mt-2">
                        {t('app.pinSetAndUnlock')}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: BACKUP */}
            {settingsTab === 'backup' && (
              <div className="space-y-4 animate-fade-in text-center py-1">
                <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-2 text-left shadow-inner">
                  <div className="flex items-center gap-2 pb-1 border-b border-[#8B5A2B]/20">
                    <Database size={18} className="text-[#8C3123]" />
                    <span className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18]">{t('app.localBackupTitle')}</span>
                  </div>
                  <p className="text-xs text-[#5A381E] leading-relaxed">
                    {t('app.backupDesc')}
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  <Button onClick={handleExportData} className="flex items-center justify-center gap-3 !py-3.5">
                    <Download size={18} />
                    {t('app.exportBtn')}
                  </Button>

                  <div className="relative">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      accept=".json" 
                      onChange={handleImportFile} 
                      className="hidden" 
                    />
                    <Button 
                      variant="secondary" 
                      onClick={() => fileInputRef.current?.click()} 
                      className="flex items-center justify-center gap-3 !py-3.5"
                    >
                      <Upload size={18} />
                      {t('app.importBtn')}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: PRIVACY */}
            {settingsTab === 'privacy' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-[#FAF4E6] p-5 rounded-2xl border border-[#8B5A2B]/40 space-y-3 shadow-inner">
                  <div className="flex items-center gap-2 pb-2 border-b border-[#8B5A2B]/30">
                    <Shield className="text-[#8C3123]" size={20} />
                    <h3 className="font-crest font-bold text-sm text-[#4A2D18]">{t('app.secure')} - OFFLINE FIRST</h3>
                  </div>
                  <p className="text-xs md:text-sm leading-relaxed text-[#3B2818]">
                    {t('app.privacyText1')}
                  </p>
                  <p className="text-xs md:text-sm leading-relaxed text-[#3B2818]">
                    {t('app.privacyText2')}
                  </p>
                  <p className="text-xs md:text-sm leading-relaxed text-[#3B2818]">
                    {t('app.privacyText3')}
                  </p>
                  <div className="pt-2 text-[11px] font-mono text-[#7A5C43] border-t border-[#8B5A2B]/20 flex justify-between">
                    <span>{t('app.version')}: 1.0.0</span>
                    <span>{t('app.status')}: {t('app.online')}</span>
                  </div>
                </div>
              </div>
            )}

            <Button onClick={closeSheet} variant="secondary" className="!py-3 mt-2">
              {t('app.close')}
            </Button>
          </div>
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

            {/* Note Rich ContentEditable Pad */}
            <div 
              className="p-4 rounded-2xl border-2 border-[#8B5A2B]/40 shadow-inner min-h-[140px] max-h-[220px] overflow-y-auto no-scrollbar"
              style={{
                backgroundColor: newNoteColor === 'yellow' ? '#FCE473' : newNoteColor === 'blue' ? '#87CEFA' : newNoteColor === 'green' ? '#98FB98' : newNoteColor === 'white' ? '#FFFFFF' : newNoteColor === 'pink' ? '#FFB6C1' : newNoteColor === 'leather' ? '#8B5A2B' : '#FFD700'
              }}
            >
              <div
                ref={noteEditorRef}
                contentEditable
                onPaste={handlePastePlain}
                data-placeholder={t('notes.placeholder')}
                className="w-full focus:outline-none text-[#2C1E16] leading-relaxed min-h-[120px]"
                style={{
                  fontFamily: getFontFamilyCSS(newNoteFontFamily),
                  fontSize: `${newNoteFontSize}px`,
                }}
              />
            </div>

            {/* Note Paper Background Colors */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#f4d093] uppercase tracking-wider block">{t('notes.paperColor')}</label>
              <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                {baseColors.map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewNoteColor(color)}
                    className={`w-10 h-10 rounded-full shrink-0 transition-transform ${newNoteColor === color ? 'scale-110 ring-4 ring-[#8C3123]' : 'hover:scale-105'}`}
                    style={{
                      backgroundColor: color === 'yellow' ? '#FCE473' : color === 'blue' ? '#87CEFA' : color === 'green' ? '#98FB98' : color === 'white' ? '#FFFFFF' : color === 'pink' ? '#FFB6C1' : color === 'leather' ? '#8B5A2B' : '#FFD700',
                      border: color === 'white' ? '1px solid #D4C5B3' : 'none',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                    }}
                  />
                ))}
              </div>
            </div>

            <Button onClick={handleSaveNote}>{editingNoteId ? t('notes.update') : t('notes.paste')}</Button>
          </div>
        )}

        {/* NEW GOAL VIEW */}
        {bottomSheetView === CONSTANTS.BOTTOM_SHEET_VIEWS.NEW_GOAL && (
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

            <Button onClick={handleCreateGoal} className="mt-4">{t('goals.start')}</Button>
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
              <SuccessAlbum goal={selectedGoal} />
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
                              onClick={() => deleteGoalLog(selectedGoal.id, log.id)} 
                              className="text-[#8C3123] hover:text-red-700 p-1 flex items-center gap-1 text-xs font-bold"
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

    </div>
  );
};
