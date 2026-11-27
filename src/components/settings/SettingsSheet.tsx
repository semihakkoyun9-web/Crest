import React, { useState, useRef } from 'react';
import {
  User,
  Globe,
  Lock,
  KeyRound,
  Database,
  Shield,
  ChevronRight,
  ChevronLeft,
  Check,
  Download,
  Upload,
  LogOut,
  RefreshCw,
  Target,
  StickyNote as StickyNoteIcon,
  CheckSquare,
  Edit3,
  Smartphone,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Haptics } from '../../utils/haptics';
import { t, AVAILABLE_LANGUAGES } from '../../locales';
import { useAuthStore } from '../../store/useAuthStore';
import { useGoalStore } from '../../store/useGoalStore';
import { useNoteStore } from '../../store/useNoteStore';
import { useDailyTaskStore } from '../../store/useDailyTaskStore';
import { exportAllData, importAllData } from '../../db/queries';
import { askConfirm, showToast } from '../../store/useFeedbackStore';
import { usePwaStore } from '../../store/usePwaStore';

type SettingsView = 'main' | 'profile' | 'language' | 'security' | 'backup' | 'privacy';

interface SettingsSheetProps {
  appPin: string;
  onPinChange: (pin: string) => void;
  onLockNow: () => void;
  currentLang: string;
  onLanguageChange: (langCode: string) => void;
  onDataRestored: () => Promise<void>;
  onClose: () => void;
}

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  appPin,
  onPinChange,
  onLockNow,
  currentLang,
  onLanguageChange,
  onDataRestored,
  onClose,
}) => {
  const [view, setView] = useState<SettingsView>('main');

  // Local profile name (used when not signed in with Google)
  const [localName, setLocalName] = useState<string>(() => localStorage.getItem('crest_profile_name') || '');
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(localName);

  // PIN states
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { user, isSyncing, lastSyncedAt, signInWithGoogle, signOut, syncToCloud } = useAuthStore();
  const { completedGoalsCount } = useGoalStore();
  const { notes } = useNoteStore();
  const { tasks: dailyTasks } = useDailyTaskStore();
  const { isInstalled, installApp } = usePwaStore();

  const currentLangObj = AVAILABLE_LANGUAGES.find((l) => l.code === currentLang) || AVAILABLE_LANGUAGES[0];

  const displayName = user?.displayName || localName.trim() || t('app.profileGuest');
  const avatarInitial = displayName.charAt(0).toUpperCase();

  const navigate = (nextView: SettingsView) => {
    Haptics.impactAsync('light');
    setPinError('');
    setNewPinInput('');
    setConfirmPinInput('');
    setIsEditingName(false);
    setView(nextView);
  };

  const handleSaveLocalName = () => {
    const trimmed = nameDraft.trim();
    localStorage.setItem('crest_profile_name', trimmed);
    setLocalName(trimmed);
    setIsEditingName(false);
    Haptics.notificationAsync('success');
  };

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
      const ok = await askConfirm({
        title: t('app.backup'),
        message: t('app.restoreConfirm'),
        confirmLabel: t('app.importBtn'),
        danger: true,
      });
      if (ok) {
        await importAllData(data);
        await onDataRestored();
        showToast(t('app.restoreSuccess'), 'success');
        onClose();
      }
    } catch {
      showToast(t('app.restoreError'), 'error');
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
    onPinChange(newPinInput);
    setNewPinInput('');
    setConfirmPinInput('');
    setPinError('');
    Haptics.notificationAsync('success');
    showToast(t('app.pinSetSuccess'), 'success');
  };

  const handleRemovePin = async () => {
    const ok = await askConfirm({
      title: t('app.removePin'),
      message: t('app.pinRemovePrompt'),
      confirmLabel: t('app.delete'),
      danger: true,
    });
    if (ok) {
      localStorage.removeItem('crest_app_pin');
      onPinChange('');
      setNewPinInput('');
      setConfirmPinInput('');
      setPinError('');
      Haptics.notificationAsync('success');
      showToast(t('app.pinRemovedSuccess'), 'info');
    }
  };

  const SubViewHeader: React.FC<{ title: string }> = ({ title }) => (
    <div className="flex items-center gap-3 pb-3 mb-1 border-b border-[#b88a44]/25">
      <button
        type="button"
        onClick={() => navigate('main')}
        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#2a1608] text-[#f4d093] hover:bg-[#3d210e] border border-[#b88a44]/40 text-xs font-crest font-bold transition-colors cursor-pointer shadow-sm"
      >
        <ChevronLeft size={15} />
        {t('app.back')}
      </button>
      <h3 className="font-crest font-bold text-sm uppercase tracking-widest text-[#f4d093] truncate">
        {title}
      </h3>
    </div>
  );

  // MAIN SETTINGS HUB (Luxury Dark Leather & Brass)
  if (view === 'main') {
    return (
      <div className="space-y-5 py-1 text-[#f4d093] animate-fade-in">
        {/* HERO PROFILE CARD */}
        <button
          type="button"
          onClick={() => navigate('profile')}
          className="w-full relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#472712] via-[#2c1609] to-[#1a0d05] p-4 border border-[#b88a44]/60 shadow-[inset_0_1px_0_rgba(244,208,147,0.22),0_10px_24px_rgba(0,0,0,0.5)] text-left transition-all hover:border-[#f4d093]/80 active:scale-[0.99] cursor-pointer group"
        >
          {/* Subtle inner brass stitch frame */}
          <div className="pointer-events-none absolute inset-1.5 rounded-xl border border-dashed border-[#b88a44]/20" />

          <div className="relative z-10 flex items-center gap-3.5">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt="Avatar"
                className="w-13 h-13 rounded-full border-2 border-[#d4a34b] shadow-[0_0_14px_rgba(212,163,75,0.3)] object-cover shrink-0"
              />
            ) : (
              <div className="w-13 h-13 rounded-full bg-gradient-to-br from-[#6e451e] to-[#231206] text-[#f4d093] flex items-center justify-center font-crest font-bold text-xl border-2 border-[#d4a34b] shadow-[0_0_14px_rgba(212,163,75,0.25)] shrink-0">
                {user || localName.trim() ? avatarInitial : <User size={22} />}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="gold-gradient-text font-crest font-bold text-base sm:text-lg tracking-wider truncate">
                  {displayName}
                </h3>
                {user && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399] shrink-0" title={t('app.connected')} />
                )}
              </div>
              <p className="text-xs text-[#d4b58a]/75 truncate mt-0.5">
                {user?.email || t('app.profileLocalDesc')}
              </p>
            </div>

            <div className="w-8 h-8 rounded-full bg-black/25 border border-[#b88a44]/30 flex items-center justify-center text-[#f4d093]/80 group-hover:text-[#f4d093] group-hover:translate-x-0.5 transition-all shrink-0">
              <ChevronRight size={16} />
            </div>
          </div>

          {/* Sleek inline stats bar inside Hero Profile Card */}
          <div className="relative z-10 grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t border-[#b88a44]/20">
            <div className="flex items-center justify-center gap-1.5 bg-black/25 rounded-lg py-1.5 px-2 border border-[#b88a44]/15">
              <Target size={13} className="text-[#e07a5f] shrink-0" />
              <span className="font-mono font-bold text-xs text-[#f4d093]">{completedGoalsCount}</span>
              <span className="text-[10px] text-[#d4b58a]/70 truncate">{t('app.statGoalsDone')}</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 bg-black/25 rounded-lg py-1.5 px-2 border border-[#b88a44]/15">
              <StickyNoteIcon size={13} className="text-[#f4d093] shrink-0" />
              <span className="font-mono font-bold text-xs text-[#f4d093]">{notes.length}</span>
              <span className="text-[10px] text-[#d4b58a]/70 truncate">{t('app.statNotes')}</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 bg-black/25 rounded-lg py-1.5 px-2 border border-[#b88a44]/15">
              <CheckSquare size={13} className="text-emerald-400 shrink-0" />
              <span className="font-mono font-bold text-xs text-[#f4d093]">{dailyTasks.length}</span>
              <span className="text-[10px] text-[#d4b58a]/70 truncate">{t('app.statTasks')}</span>
            </div>
          </div>
        </button>

        {/* GROUP 1: PREFERENCES */}
        <div className="space-y-2">
          <p className="text-[11px] font-crest font-bold uppercase tracking-[0.18em] text-[#b88a44] px-1">
            {t('app.preferences')}
          </p>
          <div className="bg-[#231207]/90 rounded-2xl border border-[#b88a44]/30 divide-y divide-[#b88a44]/15 overflow-hidden shadow-[inset_0_1px_0_rgba(244,208,147,0.08),0_6px_16px_rgba(0,0,0,0.35)]">
            {/* Language Row */}
            <button
              type="button"
              onClick={() => navigate('language')}
              className="w-full p-3.5 hover:bg-[#361d0d]/80 flex items-center gap-3.5 text-left transition-colors cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#23436e] to-[#132540] border border-[#60a5fa]/35 text-[#cfe2ff] flex items-center justify-center shrink-0 shadow-md">
                <Globe size={18} />
              </div>
              <span className="flex-1 font-crest font-bold text-xs uppercase tracking-wider text-[#f4d093]">
                {t('app.language')}
              </span>
              <span className="text-xs text-[#d4b58a] font-medium bg-black/25 px-2.5 py-1 rounded-lg border border-[#b88a44]/20">
                {currentLangObj.flag} {currentLangObj.name}
              </span>
              <ChevronRight size={16} className="text-[#b88a44]/70 group-hover:text-[#f4d093] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {/* Security (PIN) Row */}
            <button
              type="button"
              onClick={() => navigate('security')}
              className="w-full p-3.5 hover:bg-[#361d0d]/80 flex items-center gap-3.5 text-left transition-colors cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8C3123] to-[#4d1810] border border-[#f4d093]/30 text-[#fde2dc] flex items-center justify-center shrink-0 shadow-md">
                <Lock size={18} />
              </div>
              <span className="flex-1 font-crest font-bold text-xs uppercase tracking-wider text-[#f4d093]">
                {t('app.appLock')}
              </span>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full font-crest font-bold border ${
                  appPin
                    ? 'bg-emerald-900/70 text-emerald-200 border-emerald-500/40'
                    : 'bg-black/30 text-[#d4b58a]/75 border-[#b88a44]/20'
                }`}
              >
                {appPin ? t('app.activePill') : t('app.offPill')}
              </span>
              <ChevronRight size={16} className="text-[#b88a44]/70 group-hover:text-[#f4d093] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {/* Install as PWA Row */}
            <button
              type="button"
              onClick={async () => {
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
              }}
              className="w-full p-3.5 hover:bg-[#361d0d]/80 flex items-center gap-3.5 text-left transition-colors cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6e451e] to-[#3a200a] border border-[#f4d093]/35 text-[#f4d093] flex items-center justify-center shrink-0 shadow-md">
                <Smartphone size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-crest font-bold text-xs uppercase tracking-wider text-[#f4d093]">
                  {t('app.pwaInstall')}
                </p>
                <p className="text-[11px] text-[#d4b58a]/65 truncate mt-0.5">{t('app.pwaInstallDesc')}</p>
              </div>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full font-crest font-bold border shrink-0 ${
                  isInstalled
                    ? 'bg-emerald-900/70 text-emerald-200 border-emerald-500/40'
                    : 'bg-[#5a3518] text-[#f4d093] border-[#b88a44]/60'
                }`}
              >
                {isInstalled ? t('app.pwaInstalledPill') : t('app.pwaInstallShort')}
              </span>
            </button>
          </div>
        </div>

        {/* GROUP 2: DATA & PRIVACY */}
        <div className="space-y-2">
          <p className="text-[11px] font-crest font-bold uppercase tracking-[0.18em] text-[#b88a44] px-1">
            {t('app.dataAndPrivacy')}
          </p>
          <div className="bg-[#231207]/90 rounded-2xl border border-[#b88a44]/30 divide-y divide-[#b88a44]/15 overflow-hidden shadow-[inset_0_1px_0_rgba(244,208,147,0.08),0_6px_16px_rgba(0,0,0,0.35)]">
            {/* Backup Row */}
            <button
              type="button"
              onClick={() => navigate('backup')}
              className="w-full p-3.5 hover:bg-[#361d0d]/80 flex items-center gap-3.5 text-left transition-colors cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1d5940] to-[#0f3324] border border-emerald-400/30 text-emerald-200 flex items-center justify-center shrink-0 shadow-md">
                <Database size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-crest font-bold text-xs uppercase tracking-wider text-[#f4d093]">
                  {t('app.backup')}
                </p>
                <p className="text-[11px] text-[#d4b58a]/65 truncate mt-0.5">{t('app.backupShortDesc')}</p>
              </div>
              <ChevronRight size={16} className="text-[#b88a44]/70 group-hover:text-[#f4d093] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {/* Privacy & About Row */}
            <button
              type="button"
              onClick={() => navigate('privacy')}
              className="w-full p-3.5 hover:bg-[#361d0d]/80 flex items-center gap-3.5 text-left transition-colors cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7d5620] to-[#452e0e] border border-[#f4d093]/35 text-[#f4d093] flex items-center justify-center shrink-0 shadow-md">
                <Shield size={18} />
              </div>
              <span className="flex-1 font-crest font-bold text-xs uppercase tracking-wider text-[#f4d093]">
                {t('app.privacyAndAbout')}
              </span>
              <span className="text-[11px] font-mono text-[#d4b58a]/70 bg-black/25 px-2 py-0.5 rounded-md border border-[#b88a44]/15">
                v1.0.0
              </span>
              <ChevronRight size={16} className="text-[#b88a44]/70 group-hover:text-[#f4d093] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          </div>
        </div>

        {/* Quick Lock Action (only if PIN is active) */}
        {appPin && (
          <Button variant="secondary" onClick={onLockNow} className="flex items-center justify-center gap-2 !py-3">
            <Lock size={16} /> {t('app.lockNow')}
          </Button>
        )}
      </div>
    );
  }

  // SUB-VIEW: PROFILE
  if (view === 'profile') {
    return (
      <div className="space-y-4 py-1 text-[#f4d093] animate-fade-in">
        <SubViewHeader title={t('app.profile')} />

        {/* Identity Card */}
        <div className="bg-gradient-to-br from-[#3a2010] via-[#261308] to-[#1a0d05] p-5 rounded-2xl border border-[#b88a44]/45 shadow-lg flex flex-col items-center text-center gap-3">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt="Avatar"
              className="w-16 h-16 rounded-full border-2 border-[#d4a34b] shadow-[0_0_16px_rgba(212,163,75,0.3)] object-cover"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#6e451e] to-[#231206] text-[#f4d093] flex items-center justify-center font-crest font-bold text-2xl border-2 border-[#d4a34b] shadow-md">
              {user || localName.trim() ? avatarInitial : <User size={28} />}
            </div>
          )}

          {!user && isEditingName ? (
            <div className="w-full max-w-xs flex gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder={t('app.profileNamePlaceholder')}
                className="flex-1 bg-[#EFEBE1] text-[#2C1E16] px-3 py-2 rounded-xl border border-[#b88a44] focus:outline-none focus:border-[#8C3123] text-sm font-medium"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveLocalName();
                }}
              />
              <button
                type="button"
                onClick={handleSaveLocalName}
                className="px-3.5 py-2 rounded-xl bg-[#5a3518] text-[#f4d093] text-xs font-crest font-bold uppercase tracking-wider border border-[#b88a44] cursor-pointer"
              >
                {t('app.profileSaveName')}
              </button>
            </div>
          ) : (
            <div className="space-y-0.5">
              <div className="flex items-center justify-center gap-1.5">
                <h4 className="gold-gradient-text font-crest font-bold text-lg">{displayName}</h4>
                {!user && (
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(localName);
                      setIsEditingName(true);
                    }}
                    className="p-1 text-[#b88a44] hover:text-[#f4d093] transition-colors cursor-pointer"
                    title={t('app.profileNameLabel')}
                  >
                    <Edit3 size={14} />
                  </button>
                )}
              </div>
              <p className="text-xs text-[#d4b58a]/75">
                {user?.email || t('app.profileLocalDesc')}
              </p>
            </div>
          )}

          {/* Compact Stats Row */}
          <div className="grid grid-cols-3 gap-2 w-full pt-3 mt-1 border-t border-[#b88a44]/20">
            <div className="bg-black/30 rounded-xl p-2.5 flex flex-col items-center border border-[#b88a44]/15">
              <Target size={15} className="text-[#e07a5f] mb-1" />
              <span className="font-mono font-bold text-base text-[#f4d093]">{completedGoalsCount}</span>
              <span className="text-[10px] font-crest uppercase tracking-wider text-[#d4b58a]/75">
                {t('app.statGoalsDone')}
              </span>
            </div>
            <div className="bg-black/30 rounded-xl p-2.5 flex flex-col items-center border border-[#b88a44]/15">
              <StickyNoteIcon size={15} className="text-[#f4d093] mb-1" />
              <span className="font-mono font-bold text-base text-[#f4d093]">{notes.length}</span>
              <span className="text-[10px] font-crest uppercase tracking-wider text-[#d4b58a]/75">
                {t('app.statNotes')}
              </span>
            </div>
            <div className="bg-black/30 rounded-xl p-2.5 flex flex-col items-center border border-[#b88a44]/15">
              <CheckSquare size={15} className="text-emerald-400 mb-1" />
              <span className="font-mono font-bold text-base text-[#f4d093]">{dailyTasks.length}</span>
              <span className="text-[10px] font-crest uppercase tracking-wider text-[#d4b58a]/75">
                {t('app.statTasks')}
              </span>
            </div>
          </div>
        </div>

        {/* Account Section */}
        <div className="bg-[#231207]/90 p-4 rounded-2xl border border-[#b88a44]/30 space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <span className="font-crest font-bold text-xs uppercase tracking-wider text-[#f4d093]">
              {t('app.profileAccount')}
            </span>
            <span
              className={`text-[11px] px-2.5 py-0.5 rounded-full font-crest font-bold border ${
                user
                  ? 'bg-emerald-900/70 text-emerald-200 border-emerald-500/40'
                  : 'bg-black/30 text-[#d4b58a]/75 border-[#b88a44]/20'
              }`}
            >
              {user ? t('app.connected') : t('app.notConnected')}
            </span>
          </div>

          {user ? (
            <div className="space-y-3">
              {lastSyncedAt && (
                <div className="flex items-center justify-between text-xs bg-black/30 px-3 py-2 rounded-xl border border-[#b88a44]/20">
                  <span className="text-[#d4b58a]/75">{t('app.lastSynced')}</span>
                  <span className="font-mono font-semibold text-[#f4d093]">
                    {new Date(lastSyncedAt).toLocaleString()}
                  </span>
                </div>
              )}

              <Button
                onClick={async () => {
                  Haptics.impactAsync('medium');
                  const ok = await syncToCloud();
                  if (ok) {
                    await onDataRestored();
                    Haptics.notificationAsync('success');
                    showToast(t('app.syncSuccess'), 'success');
                  } else {
                    Haptics.notificationAsync('error');
                    showToast(t('app.syncError'), 'error');
                  }
                }}
                disabled={isSyncing}
                className="flex items-center justify-center gap-2 !py-3"
              >
                <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                {isSyncing ? t('app.syncing') : t('app.profileSyncAction')}
              </Button>

              <button
                type="button"
                onClick={async () => {
                  const ok = await askConfirm({
                    title: t('app.signOut'),
                    message: `${t('app.signOut')}?`,
                    confirmLabel: t('app.signOut'),
                    danger: true,
                  });
                  if (ok) {
                    Haptics.impactAsync('medium');
                    await signOut();
                  }
                }}
                className="w-full py-2 text-xs text-red-400 hover:text-red-300 font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut size={15} /> {t('app.signOut')}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#d4b58a]/80 leading-relaxed">
                {t('app.profileGoogleHint')}
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    Haptics.impactAsync('medium');
                    await signInWithGoogle();
                    await onDataRestored();
                    Haptics.notificationAsync('success');
                  } catch (e: any) {
                    Haptics.notificationAsync('error');
                    showToast(e?.message || t('app.syncError'), 'error');
                  }
                }}
                className="w-full bg-[#FAF4E6] hover:bg-white text-[#2C1E16] font-bold py-3 px-4 rounded-xl border border-[#b88a44]/60 shadow-md flex items-center justify-center gap-3 transition-all active:scale-[0.98] cursor-pointer"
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
      </div>
    );
  }

  // SUB-VIEW: LANGUAGE
  if (view === 'language') {
    return (
      <div className="space-y-4 py-1 text-[#f4d093] animate-fade-in">
        <SubViewHeader title={t('app.language')} />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto no-scrollbar p-0.5">
          {AVAILABLE_LANGUAGES.map((lang) => {
            const isSelected = currentLang === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onLanguageChange(lang.code)}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-all text-left cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-br from-[#5a3518] to-[#361d0b] text-[#FFF3D6] border-[#d4a34b] shadow-md ring-1 ring-[#d4a34b]/60'
                    : 'bg-[#231207]/90 text-[#f4d093]/85 border-[#b88a44]/25 hover:bg-[#331b0c]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xl shrink-0">{lang.flag}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-xs truncate">{lang.name}</p>
                    <p className={`text-[10px] uppercase font-mono ${isSelected ? 'text-[#f4d093]' : 'text-[#d4b58a]/60'}`}>
                      {lang.code}
                    </p>
                  </div>
                </div>
                {isSelected && <Check size={16} className="text-[#f4d093] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // SUB-VIEW: SECURITY (APP LOCK)
  if (view === 'security') {
    return (
      <div className="space-y-4 py-1 text-[#f4d093] animate-fade-in">
        <SubViewHeader title={t('app.appLock')} />

        <div className="bg-[#231207]/90 p-4 rounded-2xl border border-[#b88a44]/35 space-y-4 shadow-md">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#b88a44]/20">
            <div className="flex items-center gap-2">
              <KeyRound size={18} className="text-[#f4d093]" />
              <span className="font-crest font-bold text-xs uppercase tracking-wider text-[#f4d093]">
                {t('app.appLock')}
              </span>
            </div>
            <span
              className={`text-[11px] px-2.5 py-0.5 rounded-full font-crest font-bold border ${
                appPin
                  ? 'bg-emerald-900/70 text-emerald-200 border-emerald-500/40'
                  : 'bg-black/30 text-[#d4b58a]/75 border-[#b88a44]/20'
              }`}
            >
              {appPin ? t('app.activePill') : t('app.offPill')}
            </span>
          </div>

          <p className="text-xs text-[#d4b58a]/80 leading-relaxed">{t('app.appLockDesc')}</p>

          {appPin ? (
            <div className="space-y-3 pt-1">
              <div className="p-3 bg-black/30 rounded-xl border border-[#b88a44]/25 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Check size={16} className="text-emerald-400" />
                  <span className="text-xs font-bold text-[#f4d093]">{t('app.pinActive')}</span>
                </div>
                <button
                  type="button"
                  onClick={handleRemovePin}
                  className="text-xs font-bold text-red-400 hover:text-red-300 uppercase tracking-wider underline cursor-pointer"
                >
                  {t('app.removePin')}
                </button>
              </div>

              <Button onClick={onLockNow} className="flex items-center justify-center gap-2 !py-3">
                <Lock size={17} /> {t('app.lockNow')}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#d4b58a] uppercase tracking-wider block mb-1">
                  {t('app.newPinLabel')}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPinInput}
                  onChange={(e) => {
                    setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setPinError('');
                  }}
                  placeholder="••••"
                  className="w-full bg-[#EFEBE1] text-[#2C1E16] text-center tracking-[1em] text-xl font-mono p-3 rounded-xl border-2 border-[#b88a44]/50 focus:outline-none focus:border-[#f4d093] shadow-inner"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#d4b58a] uppercase tracking-wider block mb-1">
                  {t('app.confirmPinLabel')}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={confirmPinInput}
                  onChange={(e) => {
                    setConfirmPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setPinError('');
                  }}
                  placeholder="••••"
                  className="w-full bg-[#EFEBE1] text-[#2C1E16] text-center tracking-[1em] text-xl font-mono p-3 rounded-xl border-2 border-[#b88a44]/50 focus:outline-none focus:border-[#f4d093] shadow-inner"
                />
              </div>

              {pinError && (
                <p className="text-xs text-red-400 font-bold text-center animate-pulse">{pinError}</p>
              )}

              <Button onClick={handleSetPin} className="!py-3.5 mt-1">
                {t('app.pinSetAndUnlock')}
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // SUB-VIEW: BACKUP
  if (view === 'backup') {
    return (
      <div className="space-y-4 py-1 text-[#f4d093] animate-fade-in">
        <SubViewHeader title={t('app.backup')} />

        <div className="bg-[#231207]/90 p-4 rounded-2xl border border-[#b88a44]/35 space-y-2 shadow-md">
          <div className="flex items-center gap-2 pb-1.5 border-b border-[#b88a44]/20">
            <Database size={18} className="text-emerald-400" />
            <span className="font-crest font-bold text-xs uppercase tracking-wider text-[#f4d093]">
              {t('app.localBackupTitle')}
            </span>
          </div>
          <p className="text-xs text-[#d4b58a]/80 leading-relaxed">{t('app.backupDesc')}</p>
        </div>

        <div className="space-y-2.5">
          <Button onClick={handleExportData} className="flex items-center justify-center gap-2.5 !py-3.5">
            <Download size={18} />
            {t('app.exportBtn')}
          </Button>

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
            className="flex items-center justify-center gap-2.5 !py-3.5"
          >
            <Upload size={18} />
            {t('app.importBtn')}
          </Button>
        </div>
      </div>
    );
  }

  // SUB-VIEW: PRIVACY & ABOUT
  return (
    <div className="space-y-4 py-1 text-[#f4d093] animate-fade-in">
      <SubViewHeader title={t('app.privacyAndAbout')} />

      <div className="bg-[#231207]/90 p-5 rounded-2xl border border-[#b88a44]/35 space-y-3 shadow-md">
        <div className="flex items-center gap-2 pb-2 border-b border-[#b88a44]/25">
          <Shield className="text-[#f4d093]" size={19} />
          <h4 className="font-crest font-bold text-sm text-[#f4d093]">{t('app.secure')}</h4>
        </div>
        <p className="text-xs md:text-sm leading-relaxed text-[#e8d5b5]/90">{t('app.privacyText1')}</p>
        <p className="text-xs md:text-sm leading-relaxed text-[#e8d5b5]/90">{t('app.privacyText2')}</p>
        <p className="text-xs md:text-sm leading-relaxed text-[#e8d5b5]/90">{t('app.privacyText3')}</p>
        <div className="pt-2.5 text-[11px] font-mono text-[#b88a44] border-t border-[#b88a44]/20 flex justify-between">
          <span>{t('app.version')}: 1.0.0</span>
          <span>{t('app.status')}: {t('app.online')}</span>
        </div>
      </div>
    </div>
  );
};
