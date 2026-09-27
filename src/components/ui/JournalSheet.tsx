import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Settings, Trash2, RotateCcw, X, BookOpen, AlignLeft, Square, Bookmark, Library, Plus, Edit3, Check, Book as BookIcon } from 'lucide-react';
import { useJournalStore } from '../../store/useJournalStore';
import { Notebook } from '../../db/schema';
import { Haptics } from '../../utils/haptics';
import { Button } from './Button';
import { RichTextToolbar } from './RichTextToolbar';
import { FONT_FAMILIES, getFontFamilyCSS, FONT_SIZE_CONFIG } from '../../constants/typography';
import { t } from '../../locales';
import { insertPlainTextAtCursor } from '../../utils/sanitizeText';
import * as db from '../../db/queries';

const getLastPageForNotebook = (notebookId: string, pageCount: number): number => {
  try {
    const saved = localStorage.getItem(`crest_journal_last_page_${notebookId}`);
    if (saved !== null) {
      const idx = parseInt(saved, 10);
      if (!isNaN(idx) && idx >= 0 && idx < pageCount) {
        return idx;
      }
    }
  } catch (e) {}
  return 0;
};

export const JournalSheet: React.FC = () => {
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isSettingsView, setIsSettingsView] = useState(false);
  const { 
    isOpen, 
    setIsOpen, 
    viewMode,
    setViewMode,
    notebooks,
    activeNotebook,
    pages, 
    settings, 
    loadNotebooks,
    selectNotebook,
    createNotebook,
    updateNotebookDetails,
    deleteNotebookItem,
    addPage, 
    updatePageContent, 
    deletePage, 
    updateSettings, 
    resetJournal 
  } = useJournalStore();

  const editorRef = useRef<HTMLDivElement>(null);

  // New Notebook Form State
  const [isCreatingNotebook, setIsCreatingNotebook] = useState(false);
  const [newNotebookTitle, setNewNotebookTitle] = useState('');
  const [newNotebookColor, setNewNotebookColor] = useState<Notebook['cover_color']>('espresso');

  // Edit Notebook in Settings State
  const [editingTitle, setEditingTitle] = useState('');
  const [editingColor, setEditingColor] = useState<Notebook['cover_color']>('espresso');
  const [isEditingCover, setIsEditingCover] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadNotebooks();
    }
  }, [isOpen]);

  useEffect(() => {
    if (activeNotebook) {
      setEditingTitle(activeNotebook.title);
      setEditingColor(activeNotebook.cover_color);
      // Restore last visited page for this notebook
      if (pages.length > 0) {
        const lastPage = getLastPageForNotebook(activeNotebook.id, pages.length);
        setCurrentPageIndex(lastPage);
      }
    }
  }, [activeNotebook?.id]);

  // Persist current page whenever page changes
  useEffect(() => {
    if (activeNotebook && pages.length > 0 && currentPageIndex >= 0 && currentPageIndex < pages.length) {
      try {
        localStorage.setItem(`crest_journal_last_page_${activeNotebook.id}`, currentPageIndex.toString());
      } catch (e) {}
    }
  }, [activeNotebook?.id, currentPageIndex, pages.length]);

  const currentPage = pages[currentPageIndex] || null;
  const paperType = settings?.paper_type || 'ruled';
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const flushCurrentPage = () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    if (editorRef.current && currentPage) {
      const currentHtml = editorRef.current.innerHTML;
      if (currentHtml !== (currentPage.content || '')) {
        updatePageContent(currentPage.id, currentHtml);
      }
    }
  };

  const handleClose = () => {
    flushCurrentPage();
    setIsOpen(false);
  };

  // Synchronize contentEditable with currentPage content strictly when in book writing view
  useEffect(() => {
    if (!isSettingsView && viewMode === 'book' && editorRef.current && currentPage) {
      if (editorRef.current.innerHTML !== (currentPage.content || '')) {
        editorRef.current.innerHTML = currentPage.content || '';
      }
    }
  }, [currentPage?.id, currentPageIndex, isOpen, viewMode, isSettingsView, activeNotebook?.id]);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const handleInput = () => {
    if (editorRef.current && currentPage) {
      const targetPageId = currentPage.id;
      const newHtml = editorRef.current.innerHTML;
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        updatePageContent(targetPageId, newHtml);
      }, 300);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    insertPlainTextAtCursor(text);
  };

  const coverThemes: Record<Notebook['cover_color'], { name: string; bg: string; border: string; spine: string; text: string }> = {
    espresso: { name: 'Klasik Espresso', bg: 'from-[#361c0c] via-[#241308] to-[#170a04]', border: '#8B5A2B', spine: '#170a04', text: '#f4d093' },
    burgundy: { name: 'Mühür Bordo', bg: 'from-[#5e1212] via-[#3d0909] to-[#200404]', border: '#b84444', spine: '#200404', text: '#fbe2e2' },
    navy: { name: 'Gece Mavisi', bg: 'from-[#122642] via-[#091526] to-[#040912]', border: '#447db8', spine: '#040912', text: '#d9e8fa' },
    emerald: { name: 'Zümrüt Yeşili', bg: 'from-[#103b2b] via-[#08241a] to-[#03120c]', border: '#44b88a', spine: '#03120c', text: '#d7f7eb' },
    charcoal: { name: 'Asil Siyah', bg: 'from-[#2a2a2a] via-[#1a1a1a] to-[#0d0d0d]', border: '#666666', spine: '#0d0d0d', text: '#e0e0e0' },
    gold: { name: 'Antik Altın', bg: 'from-[#6e4e1b] via-[#47310e] to-[#241804]', border: '#d4a34b', spine: '#241804', text: '#fff0cf' },
  };

  const goToNextPage = async () => {
    Haptics.impactAsync('light');
    flushCurrentPage();
    setIsSettingsView(false);
    if (currentPageIndex < pages.length - 1) {
      setCurrentPageIndex(currentPageIndex + 1);
    } else {
      await addPage();
      setCurrentPageIndex(pages.length);
    }
  };

  const goToPrevPage = () => {
    Haptics.impactAsync('light');
    flushCurrentPage();
    setIsSettingsView(false);
    if (currentPageIndex > 0) {
      setCurrentPageIndex(currentPageIndex - 1);
    }
  };

  const toggleSettings = () => {
    Haptics.impactAsync('medium');
    flushCurrentPage();
    setIsSettingsView(prev => !prev);
    setIsEditingCover(false);
    if (activeNotebook) {
      setEditingTitle(activeNotebook.title);
      setEditingColor(activeNotebook.cover_color);
    }
  };

  const handleDeletePage = async () => {
    Haptics.impactAsync('heavy');
    if (currentPage) {
      if (confirm(t('journal.tearConfirm'))) {
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
          saveTimeoutRef.current = null;
        }
        const pageIdToDelete = currentPage.id;
        const remainingPages = await deletePage(pageIdToDelete);
        if (currentPageIndex >= remainingPages.length) {
          setCurrentPageIndex(Math.max(0, remainingPages.length - 1));
        }
        setIsSettingsView(false);
      }
    }
  };

  const handleSaveCoverEdits = async () => {
    if (activeNotebook && editingTitle.trim()) {
      await updateNotebookDetails(activeNotebook.id, {
        title: editingTitle.trim(),
        cover_color: editingColor
      });
      setIsEditingCover(false);
      Haptics.notificationAsync('success');
    }
  };

  const handleDeleteCurrentNotebook = async () => {
    if (activeNotebook && confirm(t('journal.deleteNotebookConfirm'))) {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
      Haptics.notificationAsync('warning');
      await deleteNotebookItem(activeNotebook.id);
      setCurrentPageIndex(0);
      setIsSettingsView(false);
    }
  };

  const handleCreateNewNotebook = async () => {
    const titleToUse = newNotebookTitle.trim() || 'Yeni Defter';
    try {
      flushCurrentPage();
      Haptics.notificationAsync('success');
      await createNotebook(titleToUse, newNotebookColor);
      setNewNotebookTitle('');
      setIsCreatingNotebook(false);
      setCurrentPageIndex(0);
      setIsSettingsView(false);
    } catch (e) {
      console.error('Create notebook error:', e);
    }
  };

  const activeCoverStyle = activeNotebook ? coverThemes[activeNotebook.cover_color] || coverThemes.espresso : coverThemes.espresso;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[70]"
          />

          {/* Journal Sheet Modal */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-x-0 bottom-0 h-[88vh] md:h-[92vh] max-w-5xl mx-auto bg-[#241409] z-[80] shadow-[0_-15px_50px_rgba(0,0,0,0.9)] border-t-4 border-x-4 border-[#b88a44] flex flex-col rounded-t-3xl overflow-hidden"
          >
            {/* Top Bar / Book Spine Trim */}
            <div className="bg-gradient-to-r from-[#170a04] via-[#4a2711] to-[#170a04] h-14 px-5 flex items-center justify-between border-b-2 border-[#b88a44]/50 shrink-0 shadow-md">
              <div className="flex items-center gap-3">
                {viewMode === 'bookshelf' ? (
                  <Library size={22} className="text-[#f4d093]" />
                ) : (
                  <Bookmark size={20} className="text-[#f4d093]" />
                )}
                <span className="gold-gradient-text text-lg md:text-xl font-bold tracking-widest uppercase drop-shadow truncate max-w-[280px] md:max-w-md">
                  {viewMode === 'bookshelf' 
                    ? t('journal.bookshelfTitle')
                    : isSettingsView 
                      ? t('journal.settingsTitle') 
                      : (activeNotebook?.title || t('journal.title'))}
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                {viewMode === 'book' && (
                  <button
                    onClick={() => {
                      Haptics.impactAsync('light');
                      flushCurrentPage();
                      setIsSettingsView(false);
                      setViewMode('bookshelf');
                    }}
                    className="px-3 py-1.5 brass-btn rounded-xl text-xs font-crest font-bold text-[#f4d093] flex items-center gap-1.5"
                  >
                    <Library size={16} />
                    <span className="hidden sm:inline">{t('journal.myBooks')}</span>
                  </button>
                )}
                <button 
                  onClick={handleClose} 
                  className="p-2 brass-btn rounded-full text-[#f4d093] hover:scale-105 active:scale-95 transition-transform"
                  title={t('app.close')}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-3 md:p-6 bg-steampunk-leather relative flex items-center justify-center overflow-hidden">
              
              {/* VIEW 1: BOOKSHELF (Defter Kitaplığı & Gerçekçi Kapaklar) */}
              {viewMode === 'bookshelf' && (
                <div className="w-full h-full max-w-4xl flex flex-col justify-between overflow-y-auto no-scrollbar p-2">
                  <div className="mb-4 px-2">
                    <h2 className="gold-gradient-text text-xl md:text-2xl font-bold tracking-wider">{t('journal.myBooks')}</h2>
                    <p className="text-xs text-[#f4d093]/70 font-crest">Kapağa dokunarak defterinizi açın</p>
                  </div>

                  {/* Create New Notebook Modal */}
                  <AnimatePresence>
                    {isCreatingNotebook && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="mb-6 p-4 md:p-5 bg-gradient-to-b from-[#3d1f0c] to-[#241308] border-2 border-[#b88a44] rounded-2xl shadow-2xl space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-[#b88a44]/30 pb-2">
                          <h3 className="gold-gradient-text font-crest font-bold text-sm md:text-base uppercase tracking-wider flex items-center gap-2">
                            <Plus size={18} /> {t('journal.newNotebook')}
                          </h3>
                          <button 
                            type="button"
                            onClick={() => setIsCreatingNotebook(false)} 
                            className="text-[#f4d093]/70 hover:text-[#f4d093] p-1 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                          >
                            <X size={20} />
                          </button>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-[#f4d093] uppercase tracking-wider block mb-1">
                            {t('journal.notebookName')}
                          </label>
                          <input
                            type="text"
                            value={newNotebookTitle}
                            onChange={(e) => setNewNotebookTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleCreateNewNotebook();
                              }
                            }}
                            placeholder={t('journal.notebookNamePlaceholder')}
                            autoFocus
                            className="w-full bg-[#170a04] text-[#f4d093] placeholder-[#f4d093]/40 p-3 rounded-xl border border-[#b88a44]/50 focus:outline-none focus:border-[#f4d093] text-sm font-medium"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-[#f4d093] uppercase tracking-wider block mb-2">
                            {t('journal.coverColor')}
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {(Object.keys(coverThemes) as Array<Notebook['cover_color']>).map((colorKey) => {
                              const theme = coverThemes[colorKey];
                              const isSelected = newNotebookColor === colorKey;
                              return (
                                <button
                                  key={colorKey}
                                  type="button"
                                  onClick={() => {
                                    Haptics.impactAsync('light');
                                    setNewNotebookColor(colorKey);
                                  }}
                                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all text-left bg-gradient-to-r ${theme.bg} ${
                                    isSelected ? 'ring-2 ring-[#f4d093] border-white shadow-lg scale-[1.02]' : 'border-[#8B5A2B]/40 opacity-80 hover:opacity-100'
                                  }`}
                                >
                                  <div className="w-5 h-5 rounded-full border border-white/40 shadow shrink-0" style={{ backgroundColor: theme.border }} />
                                  <span className="text-xs font-bold text-white truncate flex-1">{theme.name}</span>
                                  {isSelected && <Check size={14} className="text-[#f4d093] shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={handleCreateNewNotebook}
                            className="w-full py-3.5 bg-gradient-to-b from-[#8C3123] to-[#4A1510] hover:from-[#9c392b] hover:to-[#571913] text-[#f4d093] font-crest font-bold tracking-wider rounded-xl border-2 border-[#b88a44] shadow-lg active:scale-[0.98] transition-transform flex items-center justify-center gap-2 text-sm md:text-base cursor-pointer"
                          >
                            <Plus size={18} />
                            {t('journal.newNotebook')}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Bookshelf Grid of 3D Real Notebook Covers */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6 p-2">
                    {notebooks.map((nb) => {
                      const theme = coverThemes[nb.cover_color] || coverThemes.espresso;
                      return (
                        <motion.div
                          key={nb.id}
                          whileHover={{ scale: 1.04, translateY: -4 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={async () => {
                            Haptics.impactAsync('medium');
                            flushCurrentPage();
                            await selectNotebook(nb);
                            const targetPages = await db.getJournalPages(nb.id);
                            const lastPage = getLastPageForNotebook(nb.id, targetPages.length);
                            setCurrentPageIndex(lastPage);
                            setIsSettingsView(false);
                          }}
                          className="group relative cursor-pointer flex flex-col items-center"
                        >
                          {/* 3D Realistic Book Cover */}
                          <div 
                            className={`w-full aspect-[3/4] max-w-[200px] rounded-r-2xl rounded-l-md bg-gradient-to-br ${theme.bg} p-3.5 flex flex-col justify-between relative shadow-[0_15px_30px_rgba(0,0,0,0.8),inset_0_2px_4px_rgba(255,255,255,0.2)] border-2`}
                            style={{ borderColor: theme.border }}
                          >
                            {/* Spine Shadow Effect & Stitching */}
                            <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-black/60 via-black/20 to-transparent rounded-l-md" />
                            <div className="absolute left-4 top-2 bottom-2 w-px border-r border-dashed border-[#b88a44]/50" />
                            
                            {/* Brass Corner Protectors */}
                            <div className="absolute top-0 right-0 w-6 h-6 bg-gradient-to-bl from-[#d4a34b] to-[#6e4e1b] rounded-tr-xl rounded-bl-sm border-b border-l border-[#ffe09e]/50 shadow-sm" />
                            <div className="absolute bottom-0 right-0 w-6 h-6 bg-gradient-to-tl from-[#d4a34b] to-[#6e4e1b] rounded-br-xl rounded-tl-sm border-t border-l border-[#ffe09e]/50 shadow-sm" />

                            {/* Book Title Plate / Gold Embossed Header */}
                            <div className="relative z-10 pt-4 pl-3 pr-2 text-center">
                              <div className="p-2.5 bg-black/40 backdrop-blur-xs rounded-xl border border-[#b88a44]/40 shadow-inner">
                                <h4 className="gold-gradient-text font-crest font-bold text-xs md:text-sm tracking-wider line-clamp-3 uppercase drop-shadow">
                                  {nb.title}
                                </h4>
                              </div>
                            </div>

                            {/* Center Embossed Emblem */}
                            <div className="relative z-10 flex justify-center py-2 opacity-80 group-hover:opacity-100 transition-opacity">
                              <div className="w-10 h-10 rounded-full border border-[#d4a34b]/60 flex items-center justify-center bg-black/30 shadow-inner">
                                <BookIcon size={18} className="text-[#f4d093]" />
                              </div>
                            </div>

                            {/* Book Footer & Date */}
                            <div className="relative z-10 pl-3 pr-1 text-center">
                              <span className="text-[10px] font-mono text-[#f4d093]/60 tracking-wider">
                                CREST
                              </span>
                            </div>
                          </div>

                          {/* Wooden Shelf Base underneath */}
                          <div className="w-[110%] h-3 bg-gradient-to-b from-[#3a1d0b] to-[#1a0c04] rounded-md shadow-lg mt-2 border-t border-[#8B5A2B]/40" />
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* VIEW 2: BOOK OPEN & PAGES */}
              {viewMode === 'book' && (
                <div 
                  className={`w-full h-full max-w-4xl bg-gradient-to-br ${activeCoverStyle.bg} rounded-3xl p-3 md:p-6 shadow-[0_25px_60px_rgba(0,0,0,0.95)] border-4 relative flex flex-col justify-between`}
                  style={{ borderColor: activeCoverStyle.border }}
                >
                  {/* Leather Cover Texture Elements */}
                  <div className="leather-texture absolute inset-0 rounded-3xl pointer-events-none opacity-40"></div>
                  
                  {/* Rivets on Book Cover */}
                  <div className="rivet top-3 left-3 scale-90"></div>
                  <div className="rivet top-3 right-3 scale-90"></div>
                  <div className="rivet bottom-3 left-3 scale-90"></div>
                  <div className="rivet bottom-3 right-3 scale-90"></div>

                  {/* Parchment Page Inside */}
                  <div className="bg-parchment flex-1 rounded-2xl relative shadow-2xl p-4 md:p-8 flex flex-col overflow-hidden border-2 border-[#8B5A2B]/40">
                    
                    {/* Spine Rings / Center Binding Illusion */}
                    <div className="absolute left-2 md:left-4 top-0 bottom-0 flex flex-col justify-around py-6 pointer-events-none z-30">
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="w-2.5 h-6 bg-gradient-to-r from-[#170a04] via-[#5c3818] to-[#170a04] rounded-full border border-[#8B5A2B] shadow-md"></div>
                      ))}
                    </div>

                    {/* Page Content Container */}
                    <div className="flex-1 pl-4 md:pl-8 flex flex-col overflow-hidden relative z-10">
                      {isSettingsView ? (
                        /* SETTINGS & COVER CUSTOMIZATION VIEW */
                        <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pr-1 text-[#2C1E16]">
                          <div className="flex items-center justify-between pb-2 border-b border-[#8B5A2B]/30">
                            <h3 className="font-crest font-bold text-base md:text-lg uppercase text-[#4A2D18] flex items-center gap-2">
                              <Settings size={20} className="text-[#8C3123]" />
                              {t('journal.settingsTitle')}
                            </h3>
                            <button
                              type="button"
                              onClick={() => setIsSettingsView(false)}
                              className="text-xs font-bold text-[#8C3123] hover:underline cursor-pointer"
                            >
                              {t('journal.backToJournal')}
                            </button>
                          </div>

                          {/* SECTION: EDIT NOTEBOOK COVER & NAME */}
                          <div className="p-4 bg-[#FAF4E6] rounded-2xl border border-[#8B5A2B]/40 space-y-3 shadow-sm">
                            <div className="flex items-center justify-between">
                              <h4 className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18] flex items-center gap-1.5">
                                <Edit3 size={15} /> {t('journal.editCover')}
                              </h4>
                              {!isEditingCover && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (activeNotebook) {
                                      setEditingTitle(activeNotebook.title);
                                      setEditingColor(activeNotebook.cover_color);
                                    }
                                    setIsEditingCover(true);
                                  }}
                                  className="text-xs font-bold text-[#8C3123] hover:underline cursor-pointer"
                                >
                                  Düzenle
                                </button>
                              )}
                            </div>

                            {isEditingCover ? (
                              <div className="space-y-3 pt-1">
                                <div>
                                  <label className="text-xs font-bold text-[#4A2D18] block mb-1">
                                    {t('journal.notebookName')}
                                  </label>
                                  <input
                                    type="text"
                                    value={editingTitle}
                                    onChange={(e) => setEditingTitle(e.target.value)}
                                    placeholder="Defter İsmi..."
                                    className="w-full bg-[#EFEBE1] text-[#2C1E16] p-2.5 rounded-xl border border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] text-sm font-medium"
                                  />
                                </div>

                                <div>
                                  <label className="text-xs font-bold text-[#4A2D18] block mb-1.5">
                                    {t('journal.coverColor')}
                                  </label>
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {(Object.keys(coverThemes) as Array<Notebook['cover_color']>).map((colorKey) => {
                                      const theme = coverThemes[colorKey];
                                      const isSelected = editingColor === colorKey;
                                      return (
                                        <button
                                          key={colorKey}
                                          type="button"
                                          onClick={() => setEditingColor(colorKey)}
                                          className={`p-2 rounded-xl border flex items-center gap-2 text-left bg-gradient-to-r ${theme.bg} ${
                                            isSelected ? 'ring-2 ring-[#8C3123] border-white shadow scale-[1.02]' : 'border-[#8B5A2B]/40 opacity-80'
                                          }`}
                                        >
                                          <div className="w-4 h-4 rounded-full border border-white/40" style={{ backgroundColor: theme.border }} />
                                          <span className="text-[11px] font-bold text-white truncate">{theme.name}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="flex gap-2 pt-1">
                                  <Button onClick={handleSaveCoverEdits} className="flex-1 !py-2.5 text-xs">
                                    {t('goals.saveChanges')}
                                  </Button>
                                  <Button variant="secondary" onClick={() => setIsEditingCover(false)} className="!py-2.5 text-xs">
                                    İptal
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between p-2.5 bg-[#EAE0CA] rounded-xl border border-[#8B5A2B]/20">
                                <div>
                                  <p className="font-bold text-xs text-[#3B2818]">{activeNotebook?.title}</p>
                                  <p className="text-[11px] text-[#7A5C43]">Renk: {activeCoverStyle.name}</p>
                                </div>
                                <div className="w-6 h-6 rounded-full border border-black/20" style={{ backgroundColor: activeCoverStyle.border }} />
                              </div>
                            )}
                          </div>

                          {/* Paper Pattern Selector */}
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-[#4A2D18] uppercase tracking-wider block">
                              {t('journal.pattern')}
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                              {(['ruled', 'plain', 'grid'] as const).map((type) => (
                                <button
                                  key={type}
                                  type="button"
                                  onClick={() => {
                                    Haptics.impactAsync('light');
                                    updateSettings({ paper_type: type });
                                  }}
                                  className={`p-2.5 rounded-xl border text-xs font-crest font-bold transition-all ${
                                    paperType === type
                                      ? 'bg-[#3B2818] text-[#f4d093] border-[#8C3123] shadow-md'
                                      : 'bg-[#FAF4E6] text-[#2C1E16] border-[#8B5A2B]/40 hover:bg-[#F4ECD8]'
                                  }`}
                                >
                                  {type === 'ruled' ? t('journal.ruled') : type === 'plain' ? t('journal.plain') : t('journal.grid')}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Actions: Tear Current Page & Delete Notebook */}
                          <div className="pt-2 space-y-2 border-t border-[#8B5A2B]/20">
                            <Button 
                              variant="secondary" 
                              onClick={handleDeletePage}
                              className="w-full flex items-center justify-center gap-2 !py-2.5 text-xs text-[#8C3123] hover:text-red-700"
                            >
                              <Trash2 size={16} />
                              {t('journal.tearPage')}
                            </Button>

                            <Button 
                              variant="secondary" 
                              onClick={handleDeleteCurrentNotebook}
                              className="w-full flex items-center justify-center gap-2 !py-2.5 text-xs text-red-700 hover:bg-red-50 border-red-300"
                            >
                              <Trash2 size={16} />
                              {t('journal.deleteNotebook')}
                            </Button>
                          </div>
                        </div>
                      ) : currentPage ? (
                        /* JOURNAL WRITING PAGE */
                        <div className="flex-1 flex flex-col overflow-hidden">
                          {/* Shared Rich Text Toolbar */}
                          <div className="pb-2 border-b border-[#8B5A2B]/30 shrink-0">
                            <RichTextToolbar 
                              fontFamily={settings?.font_family || 'handwriting'}
                              fontSize={settings?.font_size || 22}
                              onFontFamilyChange={(ff) => updateSettings({ font_family: ff })}
                              onFontSizeChange={(fs) => updateSettings({ font_size: fs })}
                              showAlignment={true}
                              showFontSize={true}
                            />
                          </div>
                          
                          {/* Writing Sheet Content Area */}
                          <div className={`flex-1 overflow-y-auto no-scrollbar relative ${paperType === 'ruled' ? 'paper-ruled' : paperType === 'grid' ? 'paper-grid' : ''}`}>
                            <div
                              key={currentPage?.id || 'empty-journal-page'}
                              ref={editorRef}
                              contentEditable
                              onInput={handleInput}
                              onPaste={handlePaste}
                              data-placeholder={t('journal.placeholder')}
                              className="journal-content-editable w-full focus:outline-none min-h-[300px]"
                              style={{
                                fontFamily: getFontFamilyCSS(settings?.font_family),
                                fontSize: `${settings?.font_size || 22}px`,
                              }}
                            />
                          </div>
                          
                          <div className="text-right pt-1 text-[#7A5C43] font-serif font-bold text-xs opacity-60 shrink-0 border-t border-[#8B5A2B]/20 mt-1 flex justify-between items-center">
                            <span className="font-crest text-[10px] text-[#4A2D18] uppercase tracking-wider">{activeNotebook?.title}</span>
                            <span>~ {currentPageIndex + 1} ~</span>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Navigation */}
            <div className="bg-[#170a04] h-16 flex items-center justify-between px-6 md:px-8 shrink-0 shadow-[0_-4px_15px_rgba(0,0,0,0.6)] border-t border-[#b88a44]/30 z-20">
              {viewMode === 'book' ? (
                <>
                  <button 
                    onClick={goToPrevPage}
                    disabled={currentPageIndex <= 0 || isSettingsView}
                    className="brass-btn w-11 h-11 flex items-center justify-center rounded-full disabled:opacity-30 disabled:active:scale-100 active:scale-95 transition-transform"
                    title={t('journal.prevPage')}
                  >
                    <ChevronLeft size={22} className="text-[#f4d093]" />
                  </button>
                  
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => {
                        Haptics.impactAsync('light');
                        flushCurrentPage();
                        setIsSettingsView(false);
                        setViewMode('bookshelf');
                      }}
                      className="brass-btn px-3.5 py-2 flex items-center justify-center rounded-xl active:scale-95 transition-transform gap-1.5 text-xs font-crest font-bold text-[#f4d093]"
                      title={t('journal.backToBookshelf')}
                    >
                      <Library size={18} />
                      <span className="hidden sm:inline">{t('journal.myBooks')}</span>
                    </button>

                    <button 
                      onClick={toggleSettings}
                      className={`brass-btn w-11 h-11 flex items-center justify-center rounded-full active:scale-95 transition-transform ${isSettingsView ? 'ring-2 ring-[#f4d093]' : ''}`}
                      title={isSettingsView ? t('journal.backToJournal') : t('journal.journalSettings')}
                    >
                      {isSettingsView ? <BookOpen size={20} className="text-[#f4d093]" /> : <Settings size={20} className="text-[#f4d093]" />}
                    </button>
                  </div>
                  
                  <button 
                    onClick={goToNextPage}
                    disabled={isSettingsView}
                    className="brass-btn w-11 h-11 flex items-center justify-center rounded-full disabled:opacity-30 disabled:active:scale-100 active:scale-95 transition-transform"
                    title={t('journal.nextPage')}
                  >
                    <ChevronRight size={22} className="text-[#f4d093]" />
                  </button>
                </>
              ) : (
                <div className="w-full flex items-center justify-between">
                  <span className="text-xs text-[#f4d093]/70 font-crest">
                    Toplam {notebooks.length} Defter
                  </span>
                  <button
                    onClick={() => {
                      Haptics.impactAsync('medium');
                      setIsCreatingNotebook(true);
                    }}
                    className="brass-btn px-4 py-2 rounded-xl text-xs font-crest font-bold text-[#f4d093] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={16} /> {t('journal.newNotebook')}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
