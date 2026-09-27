import { tr } from './tr';

export type LocaleSchema = typeof tr;

export const en: LocaleSchema = {
  app: {
    title: "Crest",
    subtitle: "Goal Tracker & Journal",
    sync: "Local Synchronization",
    secure: "100% SECURE",
    status: "STATUS",
    online: "ACTIVE",
    backup: "Data Backup",
    backupDesc: "Export or restore all your notes, goals, and journal entries as JSON.",
    exportBtn: "Download Backup (JSON)",
    importBtn: "Restore Backup",
    searchPlaceholder: "Search (title or content)...",
    settings: "Settings",
    settingsTitle: "App Settings",
    general: "General",
    security: "Security",
    language: "Language",
    languageDesc: "Change the application interface language.",
    languageSelect: "Select Language",
    appLock: "App Lock (PIN)",
    appLockDesc: "Require a 4-digit PIN code when opening the app.",
    lockNow: "Lock App Now",
    pinSetSuccess: "PIN code successfully set!",
    pinRemovedSuccess: "PIN code removed.",
    enterPin: "Enter PIN Code",
    wrongPin: "Incorrect PIN! Please try again.",
    pinPrompt: "Protected Journal & Goal Tracker",
    pinActive: "4-Digit PIN Configured",
    pinRemovePrompt: "Are you sure you want to remove the app PIN?",
    pinDigitsReq: "PIN must consist of 4 digits!",
    pinMatchErr: "Entered PIN codes do not match!",
    pinSetAndUnlock: "Save PIN and Unlock",
    removePin: "Remove PIN",
    newPinLabel: "New PIN (4 Digits)",
    confirmPinLabel: "Confirm PIN",
    pinNeedSet: "You must configure a PIN code first.",
    appStateOffline: "100% Offline",
    appStateDesc: "Crest stores all your data purely in your device's local storage. No internet connection required.",
    appStateTitle: "Application Status",
    localBackupTitle: "Local Data Storage",
    restoreConfirm: "Restoring backup will replace all current data. Do you want to proceed?",
    restoreSuccess: "Data restored successfully!",
    restoreError: "Backup file is invalid or cannot be read!",
    close: "Close",
    clear: "Clear",
    delete: "Delete",
    activePill: "Active",
    privacy: "Privacy Policy",
    privacyTitle: "Privacy & Security Policy",
    privacyText1: "Crest values user privacy and data security above all else.",
    privacyText2: "This app operates offline-first. All your notes, goals, photos, and journal entries are stored primarily in your device's local storage (IndexedDB).",
    privacyText3: "Optionally sign in with your Google account to securely sync and backup your data across all your devices using Firebase Cloud.",
    version: "Version",
    cloudSync: "Cloud Sync & Backup",
    cloudSyncDesc: "Sign in with Google to backup and sync your goals, notes, and journal across all your devices.",
    signInWithGoogle: "Sign in with Google",
    signOut: "Sign Out",
    syncNow: "Backup to Cloud Now",
    restoreFromCloud: "Restore from Cloud",
    cloudStatus: "Cloud Status",
    connected: "Connected",
    notConnected: "Not Connected",
    lastSynced: "Last Sync",
    syncing: "Syncing...",
    syncSuccess: "Data backed up to cloud successfully!",
    syncFetchSuccess: "Cloud data restored successfully!",
    syncError: "An error occurred during synchronization.",
    signedInAs: "Signed in as:",
  },
  goals: {
    title: "Timeline & Goals",
    tabGoals: "GOALS",
    active: "Active",
    completed: "Completed",
    timed: "Timed",
    filterActive: "Active",
    filterTimed: "Timed",
    filterCompleted: "Completed",
    noActive: "You have no active goals",
    noActiveMessage: "You have no active goals. Add a new goal to start!",
    noTimedMessage: "You have no timed goals.",
    noCompletedMessage: "No completed goals yet. Start by completing your first goal!",
    noSearchMatch: "No goals match your search query...",
    new: "New Goal",
    edit: "Edit Goal",
    whatIsGoal: "What is your goal?",
    isTimed: "Timed Goal",
    dateTime: "End Date & Time",
    start: "Start Goal",
    saveChanges: "Save Changes",
    complete: "Complete Goal",
    delete: "Delete Goal",
    deleteConfirm: "Are you sure you want to delete this goal and all its updates?",
    addLog: "Add Update",
    howIsGoing: "How is it going?",
    save: "Save",
    photo: "Photo",
    photoAdded: "Photo Added",
    photoAddedDesc: "Your note and photo will be saved together when submitted.",
    photoChange: "Change Photo",
    photoRemove: "Remove Photo",
    successAlbum: "Success Album",
    untimed: "Untimed",
    completedStatus: "Completed",
    progress: "In progress.",
    successDesc: "Goal Successfully Completed",
    pastLogs: "Past Updates & Memories",
    tabNewLog: "New Update",
    tabHistory: "Past Memories & Logs",
    noLogsYet: "No updates added for this goal yet.",
    noAlbumLogs: "No photos or memories added for this goal yet.",
    deleteLog: "Delete Log",
    duePrefix: "DUE:",
  },
  notes: {
    title: "Sticky Notes",
    tabNotes: "NOTES",
    noNotes: "No notes yet",
    noNotesMessage: "No notes found here...",
    noSearchMatch: "No notes match your search query...",
    new: "New Note",
    edit: "Edit Note",
    placeholder: "Write what's on your mind...",
    paste: "Stick Note",
    update: "Update Note",
    paperColor: "Paper Color",
    addNew: "Add New",
  },
  journal: {
    title: "Journal & Notebooks",
    bookshelfTitle: "Notebook Bookshelf",
    myBooks: "My Notebooks",
    newNotebook: "Create New Notebook",
    notebookName: "Notebook Title",
    notebookNamePlaceholder: "e.g. 2026 Goals, Night Thoughts...",
    coverColor: "Cover Color",
    editCover: "Edit Cover",
    deleteNotebook: "Delete Notebook",
    deleteNotebookConfirm: "Are you sure you want to delete this notebook and all its pages? This cannot be undone!",
    openNotebook: "Open Notebook",
    page: "PAGE",
    tearPage: "Tear Page",
    tearConfirm: "Are you sure you want to tear out and delete this page from your notebook?",
    resetBook: "Reset Notebook",
    resetConfirm: "Are you sure you want to reset and delete all pages in this notebook?",
    settingsTitle: "Notebook Settings & Customization",
    pattern: "Paper Pattern",
    ruled: "Ruled",
    plain: "Plain",
    grid: "Grid",
    fontFamily: "Default Font",
    fontSize: "Font Size",
    handwriting: "✍️ Handwriting (Caveat)",
    modern: "🔤 Sans / Modern",
    classic: "📜 Serif / Classic",
    placeholder: "Dear journal, today...",
    prevPage: "Previous Page",
    nextPage: "Next Page / Add Page",
    journalSettings: "Notebook Settings",
    backToJournal: "Back to Notebook",
    backToBookshelf: "Back to Bookshelf",
  },
  toolbar: {
    bold: "Bold",
    italic: "Italic",
    underline: "Underline",
    color: "Ink Color",
    highlighter: "Highlighter",
    alignLeft: "Align Left",
    alignCenter: "Align Center",
    handwriting: "✍️ Handwriting (Caveat)",
    calligraphy: "🖋️ Calligraphy (Dancing)",
    typewriter: "📠 Typewriter (Vintage)",
    classic: "📜 Classic Roman (Serif)",
    gothic: "🏰 Gothic / Antique",
    modern: "🔤 Modern (Sans)",
  },
  tasks: {
    title: "Daily Tasks & Routines",
    subtitle: "Daily resetting tasks and habit tracking",
    today: "Today",
    history: "History & Stats",
    newTask: "Add New Task",
    editTask: "Edit Task",
    taskTitle: "Task Title",
    taskTitlePlaceholder: "e.g. Morning Medication, Vitamin D, Read 20 pages...",
    description: "Notes / Instructions (Optional)",
    descriptionPlaceholder: "e.g. 1 pill after meal with plenty of water...",
    category: "Category",
    catHealth: "💊 Health & Meds",
    catHabit: "🎯 Habit",
    catRoutine: "⚡ Routine",
    catWork: "💼 Work & Study",
    catPersonal: "🛡️ Personal",
    time: "Time / Reminder",
    reminder: "Notification Reminder",
    reminderDesc: "Send a reminder when it is time",
    recurrence: "Recurrence",
    recEveryday: "Every Day",
    recWeekdays: "Weekdays (Mon-Fri)",
    recWeekends: "Weekends (Sat-Sun)",
    recCustom: "Custom Days",
    completed: "Completed",
    pending: "Pending",
    allCompleted: "All Tasks Completed! Excellent job.",
    noTasksToday: "No tasks scheduled for today.",
    noTasksSub: "Add a new task to organize your day.",
    saveTask: "Save Task",
    updateTask: "Update",
    deleteTask: "Delete Task",
    deleteConfirm: "Are you sure you want to delete this task and all its history?",
    streak: "Day Streak",
    daysDone: "days completed",
    completionRate: "Completion Rate",
  },
  rewards: {
    unlocked: "New Theme Unlocked!",
    level: "Level",
    congrats: [
      "Great job!",
      "Awesome!",
      "Incredible!",
      "Keep going!",
      "You did a great job!"
    ]
  }
};

export const de: LocaleSchema = {
  ...en,
  toolbar: {
    ...en.toolbar,
    bold: "Fett",
    italic: "Kursiv",
    underline: "Unterstrichen",
    color: "Tintenfarbe",
    highlighter: "Textmarker",
    alignLeft: "Linksbündig",
    alignCenter: "Zentrieren",
    handwriting: "✍️ Handschrift (Caveat)",
    calligraphy: "🖋️ Kalligrafie (Dancing)",
    typewriter: "📠 Schreibmaschine (Vintage)",
    classic: "📜 Klassisch (Serif)",
    gothic: "🏰 Gotisch / Antik",
    modern: "🔤 Modern (Sans)",
  }
};

export const fr: LocaleSchema = {
  ...en,
  toolbar: {
    ...en.toolbar,
    bold: "Gras",
    italic: "Italique",
    underline: "Souligné",
    color: "Couleur d'encre",
    highlighter: "Surligneur",
    alignLeft: "Aligner à gauche",
    alignCenter: "Centrer",
    handwriting: "✍️ Manuscrite (Caveat)",
    calligraphy: "🖋️ Calligraphie (Dancing)",
    typewriter: "📠 Machine à écrire (Vintage)",
    classic: "📜 Classique (Serif)",
    gothic: "🏰 Gothique / Antique",
    modern: "🔤 Moderne (Sans)",
  }
};

export const es: LocaleSchema = {
  ...en,
  toolbar: {
    ...en.toolbar,
    bold: "Negrita",
    italic: "Cursiva",
    underline: "Subrayado",
    color: "Color de tinta",
    highlighter: "Resaltador",
    alignLeft: "Alinear a la izquierda",
    alignCenter: "Centrar",
    handwriting: "✍️ Manuscrita (Caveat)",
    calligraphy: "🖋️ Caligrafía (Dancing)",
    typewriter: "📠 Máquina de escribir (Vintage)",
    classic: "📜 Clásica (Serif)",
    gothic: "🏰 Gótica / Antigua",
    modern: "🔤 Moderna (Sans)",
  }
};

export const it: LocaleSchema = {
  ...en,
  toolbar: {
    ...en.toolbar,
    bold: "Grassetto",
    italic: "Corsivo",
    underline: "Sottolineato",
    color: "Colore inchiostro",
    highlighter: "Evidenziatore",
    alignLeft: "Allinea a sinistra",
    alignCenter: "Centra",
    handwriting: "✍️ Corsivo (Caveat)",
    calligraphy: "🖋️ Calligrafia (Dancing)",
    typewriter: "📠 Macchina da scrivere (Vintage)",
    classic: "📜 Classico (Serif)",
    gothic: "🏰 Gotico / Antico",
    modern: "🔤 Moderno (Sans)",
  }
};

export const pt: LocaleSchema = {
  ...en,
  toolbar: {
    ...en.toolbar,
    bold: "Negrito",
    italic: "Itálico",
    underline: "Sublinhado",
    color: "Cor da tinta",
    highlighter: "Marca-texto",
    alignLeft: "Alinhar à esquerda",
    alignCenter: "Centralizar",
    handwriting: "✍️ Manuscrita (Caveat)",
    calligraphy: "🖋️ Caligrafia (Dancing)",
    typewriter: "📠 Máquina de escrever (Vintage)",
    classic: "📜 Clássica (Serif)",
    gothic: "🏰 Gótico / Antigo",
    modern: "🔤 Moderna (Sans)",
  }
};

export const ru: LocaleSchema = {
  ...en,
  toolbar: {
    ...en.toolbar,
    bold: "Жирный",
    italic: "Курсив",
    underline: "Подчеркнутый",
    color: "Цвет чернил",
    highlighter: "Маркер",
    alignLeft: "По левому краю",
    alignCenter: "По центру",
    handwriting: "✍️ Рукописный (Caveat)",
    calligraphy: "🖋️ Каллиграфия (Dancing)",
    typewriter: "📠 Печатная машинка (Vintage)",
    classic: "📜 Классический (Serif)",
    gothic: "🏰 Готический / Античный",
    modern: "🔤 Современный (Sans)",
  }
};

export const ja: LocaleSchema = {
  ...en,
  toolbar: {
    ...en.toolbar,
    bold: "太字",
    italic: "斜体",
    underline: "下線",
    color: "インク色",
    highlighter: "蛍光ペン",
    alignLeft: "左揃え",
    alignCenter: "中央揃え",
    handwriting: "✍️ 手書き風 (Caveat)",
    calligraphy: "🖋️ カリグラフィ (Dancing)",
    typewriter: "📠 タイプライター (Vintage)",
    classic: "📜 クラシック (Serif)",
    gothic: "🏰 ゴシック / アンティーク",
    modern: "🔤 モダン (Sans)",
  }
};

export const zh: LocaleSchema = {
  ...en,
  toolbar: {
    ...en.toolbar,
    bold: "加粗",
    italic: "斜体",
    underline: "下划线",
    color: "墨水颜色",
    highlighter: "荧光笔",
    alignLeft: "左对齐",
    alignCenter: "居中",
    handwriting: "✍️ 手写体 (Caveat)",
    calligraphy: "🖋️ 花体书法 (Dancing)",
    typewriter: "📠 打字机复古 (Vintage)",
    classic: "📜 经典衬线 (Serif)",
    gothic: "🏰 哥特 / 古典",
    modern: "🔤 现代无衬线 (Sans)",
  }
};

export const ar: LocaleSchema = {
  ...en,
  toolbar: {
    ...en.toolbar,
    bold: "عريض",
    italic: "مائل",
    underline: "تسطير",
    color: "لون الحبر",
    highlighter: "قلم التمييز",
    alignLeft: "محاذاة لليسار",
    alignCenter: "توسيط",
    handwriting: "✍️ خط اليد (Caveat)",
    calligraphy: "🖋️ خط رقعة (Dancing)",
    typewriter: "📠 آلة كاتبة (Vintage)",
    classic: "📜 كلاسيكي (Serif)",
    gothic: "🏰 قوطي / أنتيك",
    modern: "🔤 حديث (Sans)",
  }
};

export const AVAILABLE_LANGUAGES = [
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  { code: 'pt', name: 'Português', flag: '🇵🇹' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' },
];

const locales: Record<string, LocaleSchema> = {
  tr: tr as LocaleSchema,
  en,
  de,
  fr,
  es,
  it,
  pt,
  ru,
  ja,
  zh,
  ar
};

let currentLocale = localStorage.getItem('crest_language') || 'tr';

export const getLocale = () => currentLocale;

export const setLocale = (locale: string) => {
  if (locales[locale]) {
    currentLocale = locale;
    localStorage.setItem('crest_language', locale);
  }
};

export const t = (path: string): string => {
  const keys = path.split('.');
  let current: any = locales[currentLocale] || locales['tr'];
  
  for (const key of keys) {
    if (current && current[key] !== undefined) {
      current = current[key];
    } else {
      // Fallback to Turkish
      let fallback: any = locales['tr'];
      for (const fKey of keys) {
        if (fallback && fallback[fKey] !== undefined) {
          fallback = fallback[fKey];
        } else {
          return path;
        }
      }
      return fallback;
    }
  }
  
  return current;
};
