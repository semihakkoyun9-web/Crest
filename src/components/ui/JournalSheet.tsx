import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Settings, Trash2, RotateCcw, X, BookOpen, AlignLeft, Square, Bookmark, Library, Plus, Edit3, Check, Book as BookIcon } from 'lucide-react';
import { useJournalStore } from '../../store/useJournalStore';
import { Notebook } from '../../db/schema';
import { Haptics } from '../../utils/haptics';
import { Button } from './Button';
import { BottomSheet } from './BottomSheet';
import { RichTextToolbar } from './RichTextToolbar';
import { FONT_FAMILIES, getFontFamilyCSS, FONT_SIZE_CONFIG } from '../../constants/typography';
import { t } from '../../locales';
import { insertPlainTextAtCursor } from '../../utils/sanitizeText';
import { askConfirm } from '../../store/useFeedbackStore';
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
  } catch (e) { }
  return 0;
};

interface JournalSheetProps {
  embedded?: boolean;
  addTrigger?: number;
  searchQuery?: string;
}

export const JournalSheet: React.FC<JournalSheetProps> = ({ embedded = false, addTrigger, searchQuery = '' }) => {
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
  const [newNotebookPaperType, setNewNotebookPaperType] = useState<NonNullable<Notebook['paper_type']>>('ruled');

  // Edit Notebook in Settings State
  const [editingTitle, setEditingTitle] = useState('');
  const [editingColor, setEditingColor] = useState<Notebook['cover_color']>('espresso');
  const [isEditingCover, setIsEditingCover] = useState(false);

  const prevAddTriggerRef = useRef(addTrigger);

  useEffect(() => {
    if (embedded || isOpen) {
      loadNotebooks();
    }
  }, [embedded, isOpen]);

  useEffect(() => {
    if (embedded && addTrigger && addTrigger !== prevAddTriggerRef.current) {
      prevAddTriggerRef.current = addTrigger;
      if (viewMode === 'bookshelf') {
        Haptics.impactAsync('medium');
        setIsCreatingNotebook(true);
      } else {
        goToNextPage();
      }
    }
  }, [addTrigger]);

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
      } catch (e) { }
    }
  }, [activeNotebook?.id, currentPageIndex, pages.length]);

  const currentPage = pages[currentPageIndex] || null;
  const paperType = activeNotebook?.paper_type || settings?.paper_type || 'ruled';
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const getPagePreview = (html?: string): string => {
    if (!html) return '';
    return html
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(div|p|li)>/gi, ' ')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const handleDeleteSpecificPage = async (pageId: string, pageIndex: number, preview: string) => {
    Haptics.impactAsync('heavy');
    const shortPreview = preview ? `"${preview.slice(0, 60)}${preview.length > 60 ? '...' : ''}"` : t('journal.emptyPage');
    const ok = await askConfirm({
      title: `${t('journal.page')} ${pageIndex + 1} — ${t('journal.tearPage')}`,
      message: `${t('journal.tearSpecificConfirm')}\n\n${shortPreview}`,
      confirmLabel: t('journal.tearPage'),
      danger: true,
    });
    if (ok) {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
      const remainingPages = await deletePage(pageId);
      if (pageIndex < currentPageIndex) {
        setCurrentPageIndex(Math.max(0, currentPageIndex - 1));
      } else if (currentPageIndex >= remainingPages.length) {
        setCurrentPageIndex(Math.max(0, remainingPages.length - 1));
      }
    }
  };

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
  }, [currentPage?.id, currentPageIndex, embedded, isOpen, viewMode, isSettingsView, activeNotebook?.id]);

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
      const ok = await askConfirm({
        title: t('journal.tearPage'),
        message: t('journal.tearConfirm'),
        confirmLabel: t('app.delete'),
        danger: true,
      });
      if (ok) {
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
    if (!activeNotebook) return;
    const ok = await askConfirm({
      title: t('journal.deleteNotebook'),
      message: t('journal.deleteNotebookConfirm'),
      confirmLabel: t('app.delete'),
      danger: true,
    });
    if (ok) {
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
      await createNotebook(titleToUse, newNotebookColor, newNotebookPaperType);
      setNewNotebookTitle('');
      setNewNotebookPaperType('ruled');
      setIsCreatingNotebook(false);
      setCurrentPageIndex(0);
      setIsSettingsView(false);
    } catch (e) {
      console.error('Create notebook error:', e);
    }
  };

  const activeCoverStyle = activeNotebook ? coverThemes[activeNotebook.cover_color] || coverThemes.espresso : coverThemes.espresso;

  const filteredNotebooks = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return notebooks;
    return notebooks.filter((nb) => nb.title.toLowerCase().includes(q));
  }, [notebooks, searchQuery]);

  // Group notebooks into clean rows of 2 so each row shares one continuous wooden shelf
  const shelfRows = React.useMemo(() => {
    const rows: Notebook[][] = [];
    for (let i = 0; i < filteredNotebooks.length; i += 2) {
      rows.push(filteredNotebooks.slice(i, i + 2));
    }
    return rows;
  }, [filteredNotebooks]);

  const contentBody = (
    <div className={`flex-1 relative flex flex-col overflow-hidden ${embedded ? 'w-full h-full' : 'p-3 md:p-6 bg-steampunk-leather items-center justify-center'}`}>
      {/* Embedded Clean Top Bar (Left: Bookshelf, Center: Full Title, Right: Settings) */}
      {embedded && viewMode === 'book' && (
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-[#8B5A2B]/30 shrink-0">
          <button
            type="button"
            onClick={() => {
              Haptics.impactAsync('light');
              flushCurrentPage();
              setIsSettingsView(false);
              setViewMode('bookshelf');
            }}
            className="px-3 py-1.5 rounded-xl bg-[#3B2818] text-[#f4d093] text-xs font-crest font-bold flex items-center gap-1.5 border border-[#b88a44]/60 shadow-sm cursor-pointer active:scale-95 transition-transform shrink-0"
          >
            <Library size={14} />
            <span>{t('journal.myBooks')}</span>
          </button>

          <span className="font-crest font-bold text-xs sm:text-sm text-[#3B2818] uppercase tracking-wider truncate px-1 text-center flex-1">
            {activeNotebook?.title || t('journal.title')}
          </span>

          <button
            type="button"
            onClick={toggleSettings}
            className="w-8 h-8 rounded-xl bg-[#3B2818] text-[#f4d093] flex items-center justify-center border border-[#b88a44]/60 shadow-sm cursor-pointer active:scale-95 transition-transform shrink-0"
            title={t('journal.journalSettings')}
          >
            <Settings size={16} />
          </button>
        </div>
      )}

      {/* VIEW 1: BOOKSHELF (Defter Kitaplığı & Gerçekçi Kapaklar) */}
      {viewMode === 'bookshelf' && (
        <div className={`w-full h-full max-w-4xl mx-auto flex flex-col overflow-y-auto no-scrollbar ${embedded ? 'pb-24 px-1 pt-1' : 'justify-between p-2'}`}>
          <div className="mb-4 px-1 flex items-end justify-between gap-2">
            <div>
              <h2 className={`text-xl md:text-2xl font-crest font-bold tracking-wider ${embedded ? 'text-[#3B2818]' : 'gold-gradient-text'}`}>
                {t('journal.myBooks')}
              </h2>
              <p className={`text-xs font-crest ${embedded ? 'text-[#7A5C43]' : 'text-[#f4d093]/70'}`}>
                {t('journal.tapCoverHint')}
              </p>
            </div>
            {embedded && (
              <span className="text-xs font-mono font-bold text-[#7A5C43] bg-[#E2CEAB] px-2.5 py-1 rounded-lg border border-[#8B5A2B]/30 shrink-0">
                {t('journal.totalBooksPrefix')} {notebooks.length} {t('journal.totalBooksSuffix')}
              </span>
            )}
          </div>

          {/* Bookshelf Rows: 2 Books Sitting Cleanly on One Continuous Wooden Shelf per Row */}
          {shelfRows.length === 0 ? (
            <div className="text-center py-14 px-4 bg-[#FAF4E6]/50 rounded-2xl border border-dashed border-[#8B5A2B]/40 mt-4">
              <p className="text-[#8B5A2B] text-xl font-handwriting">
                {searchQuery ? t('notes.noSearchMatch') : t('journal.tapCoverHint')}
              </p>
            </div>
          ) : (
            <div className="space-y-7 max-w-xl mx-auto w-full px-1 pt-1">
              {shelfRows.map((row, rowIdx) => (
                <div key={rowIdx} className="flex flex-col">
                  {/* Row of 2 evenly aligned books */}
                  <div className="grid grid-cols-2 gap-4 sm:gap-7 px-3 sm:px-6 items-end">
                    {row.map((nb) => {
                      const theme = coverThemes[nb.cover_color] || coverThemes.espresso;
                      return (
                        <motion.div
                          key={nb.id}
                          whileHover={{ scale: 1.03, y: -4 }}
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
                          className="group relative cursor-pointer flex justify-center"
                        >
                          {/* 3D Realistic Book Cover */}
                          <div
                            className={`w-full aspect-[3/4] max-w-[168px] rounded-r-xl rounded-l-[5px] bg-gradient-to-br ${theme.bg} p-3 flex flex-col justify-between relative shadow-[0_10px_20px_rgba(0,0,0,0.45),inset_0_2px_4px_rgba(255,255,255,0.16)] border-2`}
                            style={{ borderColor: theme.border }}
                          >
                            {/* Spine Shadow & Stitching */}
                            <div className="absolute left-0 top-0 bottom-0 w-3.5 bg-gradient-to-r from-black/55 via-black/20 to-transparent rounded-l-[4px]" />
                            <div className="absolute left-3.5 top-2 bottom-2 w-px border-r border-dashed border-[#b88a44]/45" />

                            {/* Brass Corner Protectors */}
                            <div className="absolute top-0 right-0 w-5 h-5 bg-gradient-to-bl from-[#d4a34b] to-[#6e4e1b] rounded-tr-[10px] rounded-bl-sm border-b border-l border-[#ffe09e]/50 shadow-sm" />
                            <div className="absolute bottom-0 right-0 w-5 h-5 bg-gradient-to-tl from-[#d4a34b] to-[#6e4e1b] rounded-br-[10px] rounded-tl-sm border-t border-l border-[#ffe09e]/50 shadow-sm" />

                            {/* Book Title Plate */}
                            <div className="relative z-10 pt-3 pl-2.5 pr-1 text-center">
                              <div className="px-2 py-2 bg-black/35 rounded-lg border border-[#b88a44]/40 shadow-inner">
                                <h4 className="gold-gradient-text font-crest font-bold text-[11px] sm:text-xs tracking-wider line-clamp-2 uppercase drop-shadow">
                                  {nb.title}
                                </h4>
                              </div>
                            </div>

                            {/* Center Emblem */}
                            <div className="relative z-10 flex justify-center opacity-80 group-hover:opacity-100 transition-opacity">
                              <div className="w-9 h-9 rounded-full border border-[#d4a34b]/60 flex items-center justify-center bg-black/30 shadow-inner">
                                <BookIcon size={16} className="text-[#f4d093]" />
                              </div>
                            </div>

                            {/* Book Footer */}
                            <div className="relative z-10 pl-2 text-center">
                              <span className="text-[9px] font-mono text-[#f4d093]/60 tracking-widest">
                                CREST
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Single Continuous Handcrafted Wooden Shelf Plank */}
                  <div className="w-full h-3.5 bg-gradient-to-b from-[#6e4020] via-[#482610] to-[#231106] rounded-md border-t border-[#c99e52]/50 shadow-[0_6px_12px_rgba(0,0,0,0.4)] mt-1.5 relative z-0" />
                </div>
              ))}
            </div>
          )}

          {/* Create New Notebook Unified BottomSheet (Matches Defter Ayarları) */}
          <BottomSheet
            isOpen={isCreatingNotebook}
            onClose={() => setIsCreatingNotebook(false)}
            title={t('journal.newNotebook')}
          >
            <div className="space-y-4 text-[#2C1E16]">
              {/* 1. Name & Cover Color Card */}
              <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-3.5 shadow-inner">
                <div>
                  <label className="text-xs font-crest font-bold text-[#4A2D18] uppercase tracking-wider block mb-1.5">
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
                    className="w-full bg-[#EFEBE1] text-[#2C1E16] placeholder-[#8B5A2B]/70 p-3.5 rounded-xl border border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] text-sm font-medium shadow-inner"
                  />
                </div>

                <div>
                  <label className="text-xs font-crest font-bold text-[#4A2D18] uppercase tracking-wider block mb-2">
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
                          className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all text-left bg-gradient-to-r cursor-pointer ${theme.bg} ${
                            isSelected ? 'ring-2 ring-[#8C3123] border-white shadow-md scale-[1.02]' : 'border-[#8B5A2B]/40 opacity-85 hover:opacity-100'
                          }`}
                        >
                          <div className="w-4 h-4 rounded-full border border-white/40 shadow shrink-0" style={{ backgroundColor: theme.border }} />
                          <span className="text-xs font-bold text-white truncate flex-1">{theme.name}</span>
                          {isSelected && <Check size={14} className="text-[#f4d093] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 2. Per-Notebook Paper Pattern Card (identical to Defter Ayarları) */}
              <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-3 shadow-inner">
                <h4 className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18]">
                  {t('journal.paperForThisBook')}
                </h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['ruled', 'plain', 'grid'] as const).map((type) => {
                    const isSelected = newNotebookPaperType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          Haptics.impactAsync('light');
                          setNewNotebookPaperType(type);
                        }}
                        className={`p-2.5 rounded-xl border-2 flex flex-col items-center gap-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#3B2818] text-[#f4d093] border-[#b88a44] shadow-md'
                            : 'bg-[#EFEBE1] text-[#3B2818] border-[#8B5A2B]/30 hover:bg-[#FAF4E6]'
                        }`}
                      >
                        <div
                          className={`w-full h-10 rounded-lg border border-[#8B5A2B]/40 bg-[#E6CE9F] ${
                            type === 'ruled' ? 'paper-ruled' : type === 'grid' ? 'paper-grid' : ''
                          }`}
                        />
                        <span className="font-crest font-bold text-[11px] uppercase tracking-wider">
                          {type === 'ruled' ? t('journal.ruled') : type === 'plain' ? t('journal.plain') : t('journal.grid')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button onClick={handleCreateNewNotebook} className="flex items-center justify-center gap-2 !py-3.5">
                <Plus size={18} />
                {t('journal.newNotebook')}
              </Button>
            </div>
          </BottomSheet>
        </div>
      )}

      {/* VIEW 2: BOOK OPEN & PAGES */}
      {viewMode === 'book' && (
        <div
          className={
            embedded
              ? 'w-full flex-1 flex flex-col overflow-hidden'
              : `w-full h-full max-w-4xl bg-gradient-to-br ${activeCoverStyle.bg} rounded-3xl p-3 md:p-6 shadow-[0_25px_60px_rgba(0,0,0,0.95)] border-4 relative flex flex-col justify-between`
          }
          style={embedded ? undefined : { borderColor: activeCoverStyle.border }}
        >
          {!embedded && (
            <>
              {/* Leather Cover Texture Elements */}
              <div className="leather-texture absolute inset-0 rounded-3xl pointer-events-none opacity-40"></div>

              {/* Rivets on Book Cover */}
              <div className="rivet top-3 left-3 scale-90"></div>
              <div className="rivet top-3 right-3 scale-90"></div>
              <div className="rivet bottom-3 left-3 scale-90"></div>
              <div className="rivet bottom-3 right-3 scale-90"></div>
            </>
          )}

          {/* Parchment Page Inside */}
          <div className={
            embedded
              ? 'flex-1 flex flex-col overflow-hidden relative'
              : 'bg-parchment flex-1 rounded-2xl relative shadow-2xl p-4 md:p-8 flex flex-col overflow-hidden border-2 border-[#8B5A2B]/40'
          }>

            {!embedded && (
              /* Spine Rings / Center Binding Illusion */
              <div className="absolute left-2 md:left-4 top-0 bottom-0 flex flex-col justify-around py-6 pointer-events-none z-30">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="w-2.5 h-6 bg-gradient-to-r from-[#170a04] via-[#5c3818] to-[#170a04] rounded-full border border-[#8B5A2B] shadow-md"></div>
                ))}
              </div>
            )}

            {/* Page Content Container */}
            <div className={`flex-1 flex flex-col overflow-hidden relative z-10 ${embedded ? '' : 'pl-4 md:pl-8'}`}>
              {currentPage ? (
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
                      className="journal-content-editable w-full focus:outline-none min-h-[260px] pb-6"
                      style={{
                        fontFamily: getFontFamilyCSS(settings?.font_family),
                        fontSize: `${settings?.font_size || 22}px`,
                      }}
                    />
                  </div>

                  {/* Clean Bottom Footer Bar (utilizes bottom space cleanly next to + button) */}
                  <div className={`pt-2.5 mt-1 border-t border-[#8B5A2B]/25 shrink-0 flex items-center justify-between gap-2 ${embedded ? 'pr-16 pb-1' : ''}`}>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={goToPrevPage}
                        disabled={currentPageIndex <= 0}
                        className="w-8 h-8 rounded-xl bg-[#3B2818] text-[#f4d093] flex items-center justify-center border border-[#b88a44]/60 shadow-sm disabled:opacity-30 active:scale-95 transition-transform cursor-pointer"
                        title={t('journal.prevPage')}
                      >
                        <ChevronLeft size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={toggleSettings}
                        className="px-3 py-1.5 rounded-xl bg-[#E2CEAB] hover:bg-[#FAF4E6] text-[#3B2818] border border-[#8B5A2B]/40 font-crest font-bold text-xs tracking-wider shadow-xs cursor-pointer transition-colors"
                        title={t('journal.pageManagement')}
                      >
                        {t('journal.page')} {currentPageIndex + 1} / {Math.max(1, pages.length)}
                      </button>

                      <button
                        type="button"
                        onClick={goToNextPage}
                        className="w-8 h-8 rounded-xl bg-[#3B2818] text-[#f4d093] flex items-center justify-center border border-[#b88a44]/60 shadow-sm active:scale-95 transition-transform cursor-pointer"
                        title={t('journal.nextPage')}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {/* UNIFIED NOTEBOOK SETTINGS BOTTOM SHEET */}
          <BottomSheet
            isOpen={isSettingsView}
            onClose={() => setIsSettingsView(false)}
            title={t('journal.settingsTitle')}
          >
            <div className="space-y-5 text-[#2C1E16]">
              {/* 1. COVER & TITLE */}
              <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-3 shadow-inner">
                <div className="flex items-center justify-between">
                  <h4 className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18] flex items-center gap-1.5">
                    <Edit3 size={15} className="text-[#8C3123]" /> {t('journal.editCover')}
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
                      {t('journal.editBtn')}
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
                        placeholder={t('journal.notebookNamePlaceholder')}
                        className="w-full bg-[#EFEBE1] text-[#2C1E16] p-3 rounded-xl border border-[#8B5A2B]/40 focus:outline-none focus:border-[#8C3123] text-sm font-medium"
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
                              className={`p-2 rounded-xl border flex items-center gap-2 text-left bg-gradient-to-r cursor-pointer ${theme.bg} ${
                                isSelected ? 'ring-2 ring-[#8C3123] border-white shadow scale-[1.02]' : 'border-[#8B5A2B]/40 opacity-85'
                              }`}
                            >
                              <div className="w-4 h-4 rounded-full border border-white/40 shrink-0" style={{ backgroundColor: theme.border }} />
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
                      <Button variant="secondary" onClick={() => setIsEditingCover(false)} className="!w-auto px-4 !py-2.5 text-xs">
                        {t('journal.cancelBtn')}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3 bg-[#EFEBE1] rounded-xl border border-[#8B5A2B]/25">
                    <div className="min-w-0">
                      <p className="font-crest font-bold text-sm text-[#3B2818] truncate">{activeNotebook?.title}</p>
                      <p className="text-[11px] text-[#7A5C43]">{t('journal.colorLabel')}: {activeCoverStyle.name}</p>
                    </div>
                    <div className="w-7 h-7 rounded-full border-2 border-white/70 shadow shrink-0" style={{ backgroundColor: activeCoverStyle.border }} />
                  </div>
                )}
              </div>

              {/* 2. PER-NOTEBOOK PAPER PATTERN */}
              <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-3 shadow-inner">
                <h4 className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18]">
                  {t('journal.paperForThisBook')}
                </h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['ruled', 'plain', 'grid'] as const).map((type) => {
                    const isSelected = paperType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          if (!activeNotebook) return;
                          Haptics.impactAsync('light');
                          updateNotebookDetails(activeNotebook.id, { paper_type: type });
                        }}
                        className={`p-2.5 rounded-xl border-2 flex flex-col items-center gap-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#3B2818] text-[#f4d093] border-[#b88a44] shadow-md'
                            : 'bg-[#EFEBE1] text-[#3B2818] border-[#8B5A2B]/30 hover:bg-[#FAF4E6]'
                        }`}
                      >
                        <div
                          className={`w-full h-10 rounded-lg border border-[#8B5A2B]/40 bg-[#E6CE9F] ${
                            type === 'ruled' ? 'paper-ruled' : type === 'grid' ? 'paper-grid' : ''
                          }`}
                        />
                        <span className="font-crest font-bold text-[11px] uppercase tracking-wider">
                          {type === 'ruled' ? t('journal.ruled') : type === 'plain' ? t('journal.plain') : t('journal.grid')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. DETAILED PAGE MANAGEMENT (Preview + Jump + Tear Specific Page) */}
              <div className="bg-[#FAF4E6] p-4 rounded-2xl border border-[#8B5A2B]/40 space-y-2.5 shadow-inner">
                <div className="flex items-center justify-between">
                  <h4 className="font-crest font-bold text-xs uppercase tracking-wider text-[#4A2D18]">
                    {t('journal.pageManagement')} ({pages.length})
                  </h4>
                </div>
                <p className="text-[11px] text-[#7A5C43]">{t('journal.pageManagementHint')}</p>

                <div className="space-y-2 max-h-56 overflow-y-auto no-scrollbar pt-1">
                  {pages.map((p, idx) => {
                    const preview = getPagePreview(p.content);
                    const isCurrent = idx === currentPageIndex;
                    return (
                      <div
                        key={p.id}
                        className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all ${
                          isCurrent
                            ? 'bg-[#E2CEAB] border-[#8C3123]/60 shadow-xs'
                            : 'bg-[#EFEBE1] border-[#8B5A2B]/25 hover:bg-[#E7DAC1]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            Haptics.impactAsync('light');
                            setCurrentPageIndex(idx);
                            setIsSettingsView(false);
                          }}
                          className="flex-1 min-w-0 text-left flex items-center gap-2.5 cursor-pointer"
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                            isCurrent ? 'bg-[#3B2818] text-[#f4d093]' : 'bg-[#FAF4E6] text-[#4A2D18] border border-[#8B5A2B]/30'
                          }`}>
                            #{idx + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-crest font-bold text-xs text-[#2C1E16]">
                                {t('journal.page')} {idx + 1}
                              </span>
                              {isCurrent && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#1B4332] text-white font-bold uppercase">
                                  {t('journal.currentPageBadge')}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#5A381E] truncate">
                              {preview || t('journal.emptyPage')}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteSpecificPage(p.id, idx, preview)}
                          className="p-2 rounded-lg text-[#8C3123] hover:bg-[#8C3123]/15 transition-colors shrink-0 cursor-pointer"
                          title={`${t('journal.page')} ${idx + 1} — ${t('journal.tearPage')}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4. DELETE NOTEBOOK */}
              <Button
                variant="danger"
                onClick={handleDeleteCurrentNotebook}
                className="flex items-center justify-center gap-2 !py-3.5"
              >
                <Trash2 size={17} />
                {t('journal.deleteNotebook')}
              </Button>
            </div>
          </BottomSheet>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return contentBody;
  }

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
                    className="px-3 py-1.5 brass-btn relative rounded-xl text-xs font-crest font-bold text-[#f4d093] flex items-center gap-1.5"
                  >
                    <Library size={16} />
                    <span className="hidden sm:inline">{t('journal.myBooks')}</span>
                  </button>
                )}
                <button
                  onClick={handleClose}
                  className="p-2 brass-btn relative rounded-full text-[#f4d093] hover:scale-105 active:scale-95 transition-transform"
                  title={t('app.close')}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {contentBody}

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
                    {t('journal.totalBooksPrefix')} {notebooks.length} {t('journal.totalBooksSuffix')}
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
