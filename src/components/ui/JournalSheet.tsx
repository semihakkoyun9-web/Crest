import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Settings, Trash2, RotateCcw, X, BookOpen, AlignLeft, Square, Bookmark } from 'lucide-react';
import { useJournalStore } from '../../store/useJournalStore';
import { Haptics } from '../../utils/haptics';
import { Button } from './Button';
import { RichTextToolbar } from './RichTextToolbar';
import { FONT_FAMILIES, getFontFamilyCSS, FONT_SIZE_CONFIG } from '../../constants/typography';
import { t } from '../../locales';

export const JournalSheet: React.FC = () => {
  const [currentPageIndex, setCurrentPageIndex] = useState(0); // -1 means settings page
  const { isOpen, setIsOpen, pages, settings, loadJournal, addPage, updatePageContent, deletePage, updateSettings, resetJournal } = useJournalStore();
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadJournal();
  }, []);

  const currentPage = currentPageIndex >= 0 ? pages[currentPageIndex] : null;
  const paperType = settings?.paper_type || 'ruled';
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Synchronize contentEditable with currentPage content
  useEffect(() => {
    if (editorRef.current && currentPage) {
      if (editorRef.current.innerHTML !== currentPage.content) {
        editorRef.current.innerHTML = currentPage.content || '';
      }
    }
  }, [currentPageIndex, isOpen]);

  const handleInput = () => {
    if (editorRef.current && currentPage) {
      const newHtml = editorRef.current.innerHTML;
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        updatePageContent(currentPage.id, newHtml);
      }, 300);
    }
  };

  const applyFormat = (command: string, value: string | undefined = undefined) => {
    Haptics.impactAsync('light');
    document.execCommand(command, false, value);
    if (editorRef.current && currentPage) {
      updatePageContent(currentPage.id, editorRef.current.innerHTML);
    }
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

  const goToNextPage = async () => {
    Haptics.impactAsync('light');
    if (currentPageIndex < pages.length - 1) {
      setCurrentPageIndex(currentPageIndex + 1);
    } else {
      await addPage();
      setCurrentPageIndex(pages.length);
    }
  };

  const goToPrevPage = () => {
    Haptics.impactAsync('light');
    if (currentPageIndex > 0) {
      setCurrentPageIndex(currentPageIndex - 1);
    }
  };

  const goToSettings = () => {
    Haptics.impactAsync('medium');
    setCurrentPageIndex(currentPageIndex === -1 ? 0 : -1);
  };

  const handleDeletePage = async () => {
    Haptics.impactAsync('heavy');
    if (currentPageIndex >= 0 && pages[currentPageIndex]) {
      if (confirm(t('journal.tearConfirm'))) {
        await deletePage(pages[currentPageIndex].id);
        if (currentPageIndex >= pages.length - 1) {
          setCurrentPageIndex(Math.max(0, currentPageIndex - 1));
        }
      }
    }
  };

  const handleReset = async () => {
    Haptics.impactAsync('heavy');
    if (confirm(t('journal.resetConfirm'))) {
      await resetJournal();
      setCurrentPageIndex(0);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70]"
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
                <Bookmark size={20} className="text-[#f4d093]" />
                <span className="gold-gradient-text text-lg md:text-xl font-bold tracking-widest uppercase drop-shadow">
                  {currentPageIndex === -1 ? t('journal.settingsTitle') : t('journal.title')}
                </span>
              </div>
              
              <button 
                onClick={() => setIsOpen(false)} 
                className="p-2 brass-btn rounded-full text-[#f4d093] hover:scale-105 active:scale-95 transition-transform"
                title={t('app.close')}
              >
                <X size={18} />
              </button>
            </div>

            {/* Inner Content Area - Book Cover & Pages */}
            <div className="flex-1 p-2 md:p-6 bg-steampunk-leather relative flex items-center justify-center overflow-hidden">
              
              {/* Outer Book Frame */}
              <div className="w-full h-full max-w-4xl bg-[#1c0d05] p-2 md:p-4 rounded-2xl shadow-[inset_0_0_30px_rgba(0,0,0,0.9),0_10px_30px_rgba(0,0,0,0.8)] border-2 border-[#8B5A2B]/60 flex">
                
                {/* Book Binding Stitch on Left */}
                <div className="w-6 md:w-8 journal-book-binding rounded-l-xl flex flex-col items-center justify-around py-6 shrink-0 border-r border-[#1a0c04]">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="w-2.5 h-2.5 rounded-full bg-[#b88a44] shadow-[inset_0_1px_2px_rgba(0,0,0,0.8),0_1px_1px_rgba(255,255,255,0.2)]"></div>
                  ))}
                </div>

                {/* Notebook Paper Body */}
                <div className="flex-1 bg-[#F4ECD8] rounded-r-xl shadow-[inset_15px_0_20px_rgba(0,0,0,0.12),0_4px_15px_rgba(0,0,0,0.4)] relative flex flex-col overflow-hidden" style={{ transform: 'translateZ(0)' }}>
                  
                  {/* Lightweight CSS paper texture overlay */}
                  <div className="absolute inset-0 pointer-events-none opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.3) 0%, rgba(139,69,19,0.15) 100%), repeating-linear-gradient(45deg, rgba(139,69,19,0.03) 0px, rgba(139,69,19,0.03) 1px, transparent 1px, transparent 4px)' }}></div>

                  <div className="flex-1 relative z-10 p-3 md:p-6 flex flex-col overflow-hidden">
                    {currentPageIndex === -1 && settings ? (
                      /* SETTINGS VIEW */
                      <div className="flex-1 flex flex-col items-center justify-center space-y-5 animate-fade-in max-w-md mx-auto w-full py-4 overflow-y-auto no-scrollbar">
                        <div className="text-center">
                          <h3 className="font-serif text-2xl font-bold text-[#3B2818] tracking-wide">{t('journal.settingsTitle')}</h3>
                          <div className="w-24 h-0.5 bg-[#8B5A2B] mx-auto mt-2"></div>
                        </div>
                        
                        <div className="space-y-4 w-full bg-[#E8DCBE] p-5 rounded-2xl border-2 border-[#8B5A2B]/50 shadow-md">
                          {/* Paper Type (Ruled / Plain / Grid) */}
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-[#5A381E] uppercase tracking-widest block">
                              {t('journal.pattern')}
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                              <button
                                type="button"
                                onClick={() => updateSettings({ paper_type: 'ruled' })}
                                className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-all ${paperType === 'ruled' ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-inner' : 'bg-[#F4ECD8] text-[#3B2818] border-[#8B5A2B]/40 hover:bg-[#FAF6ED]'}`}
                              >
                                <AlignLeft size={16} /> {t('journal.ruled')}
                              </button>
                              <button
                                type="button"
                                onClick={() => updateSettings({ paper_type: 'blank' })}
                                className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-all ${paperType === 'blank' ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-inner' : 'bg-[#F4ECD8] text-[#3B2818] border-[#8B5A2B]/40 hover:bg-[#FAF6ED]'}`}
                              >
                                <BookOpen size={16} /> {t('journal.plain')}
                              </button>
                              <button
                                type="button"
                                onClick={() => updateSettings({ paper_type: 'grid' })}
                                className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-all ${paperType === 'grid' ? 'bg-[#3B2818] text-[#f4d093] border-[#1a0d05] shadow-inner' : 'bg-[#F4ECD8] text-[#3B2818] border-[#8B5A2B]/40 hover:bg-[#FAF6ED]'}`}
                              >
                                <Square size={16} /> {t('journal.grid')}
                              </button>
                            </div>
                          </div>

                          {/* Font Selection */}
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-[#5A381E] uppercase tracking-widest block">
                              {t('journal.fontFamily')}
                            </label>
                            <select 
                              value={settings.font_family}
                              onChange={e => updateSettings({ font_family: e.target.value })}
                              className="w-full bg-[#F4ECD8] border-2 border-[#8B5A2B]/50 rounded-xl px-4 py-2.5 text-[#2C1E16] font-bold focus:outline-none focus:border-[#8C3123] shadow-inner text-sm cursor-pointer"
                            >
                              {FONT_FAMILIES.map(font => (
                                <option key={font.id} value={font.id}>
                                  {t(font.nameKey) !== font.nameKey ? t(font.nameKey) : font.previewName}
                                </option>
                              ))}
                            </select>
                          </div>
                          
                          {/* Font Size Slider */}
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <label className="text-xs font-bold text-[#5A381E] uppercase tracking-widest">
                                {t('journal.fontSize')}
                              </label>
                              <span className="font-mono font-bold text-xs bg-[#3B2818] text-[#F4ECD8] px-2.5 py-0.5 rounded-full">
                                {settings.font_size}px
                              </span>
                            </div>
                            <input 
                              type="range" min={FONT_SIZE_CONFIG.MIN} max={FONT_SIZE_CONFIG.MAX} step={FONT_SIZE_CONFIG.STEP}
                              value={settings.font_size}
                              onChange={e => updateSettings({ font_size: parseInt(e.target.value) })}
                              className="w-full accent-[#8C3123] cursor-pointer h-2 bg-[#C9B99F] rounded-lg"
                            />
                          </div>
                        </div>

                        {/* Reset Book Button */}
                        <div className="w-full">
                          <Button variant="danger" onClick={handleReset} className="flex items-center justify-center gap-2 !py-3">
                            <RotateCcw size={16} />
                            {t('journal.resetBook')}
                          </Button>
                        </div>
                      </div>
                    ) : currentPage ? (
                      /* PAGE WRITING VIEW */
                      <div className="flex-1 flex flex-col h-full overflow-hidden">
                        
                        {/* Top Page Header & Rich Text Toolbar */}
                        <div className="flex flex-col gap-2 pb-2 mb-1 border-b border-[#8B5A2B]/30 shrink-0">
                          
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-[#8B5A2B] font-mono uppercase tracking-wider font-bold">
                              {t('journal.page')} {currentPageIndex + 1} / {pages.length}
                            </span>
                            <button 
                              onClick={handleDeletePage} 
                              className="p-1 px-2 text-[#8C3123] hover:bg-[#8C3123]/15 rounded-lg transition-colors flex items-center gap-1 text-xs font-bold font-serif" 
                              title={t('journal.tearPage')}
                            >
                              <Trash2 size={15} /> {t('journal.tearPage')}
                            </button>
                          </div>

                          {/* Rich Text Format Bar (Using shared RichTextToolbar) */}
                          <RichTextToolbar 
                            fontFamily={settings?.font_family || 'handwriting'}
                            onFontFamilyChange={(newFont) => updateSettings({ font_family: newFont })}
                            fontSize={settings?.font_size || 22}
                            onFontSizeChange={(newSize) => updateSettings({ font_size: newSize })}
                            onFormatApply={applyFormat}
                            showAlignment={true}
                            showFontSize={true}
                          />
                        </div>
                        
                        {/* Writing Sheet Content Area */}
                        <div className={`flex-1 overflow-y-auto no-scrollbar relative ${paperType === 'ruled' ? 'paper-ruled' : paperType === 'grid' ? 'paper-grid' : ''}`}>
                          <div
                            ref={editorRef}
                            contentEditable
                            onInput={handleInput}
                            data-placeholder={t('journal.placeholder')}
                            className="journal-content-editable w-full focus:outline-none min-h-[300px]"
                            style={{
                              fontFamily: getFontFamilyCSS(settings?.font_family),
                              fontSize: `${settings?.font_size || 22}px`,
                            }}
                          />
                        </div>
                        
                        <div className="text-right pt-1 text-[#7A5C43] font-serif font-bold text-xs opacity-60 shrink-0 border-t border-[#8B5A2B]/20 mt-1">
                          ~ {currentPageIndex + 1} ~
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Navigation */}
            <div className="bg-[#170a04] h-16 flex items-center justify-between px-8 shrink-0 shadow-[0_-4px_15px_rgba(0,0,0,0.6)] border-t border-[#b88a44]/30 z-20">
              <button 
                onClick={goToPrevPage}
                disabled={currentPageIndex <= 0}
                className="brass-btn w-11 h-11 flex items-center justify-center rounded-full disabled:opacity-30 disabled:active:scale-100 active:scale-95 transition-transform"
                title={t('journal.prevPage')}
              >
                <ChevronLeft size={22} className="text-[#f4d093]" />
              </button>
              
              <button 
                onClick={goToSettings}
                className={`brass-btn w-12 h-12 flex items-center justify-center rounded-full active:scale-95 transition-transform ${currentPageIndex === -1 ? 'ring-2 ring-[#f4d093]' : ''}`}
                title={currentPageIndex === -1 ? t('journal.backToJournal') : t('journal.journalSettings')}
              >
                {currentPageIndex === -1 ? <BookOpen size={22} className="text-[#f4d093]" /> : <Settings size={22} className="text-[#f4d093]" />}
              </button>
              
              <button 
                onClick={goToNextPage}
                disabled={currentPageIndex === -1}
                className="brass-btn w-11 h-11 flex items-center justify-center rounded-full disabled:opacity-30 disabled:active:scale-100 active:scale-95 transition-transform"
                title={t('journal.nextPage')}
              >
                <ChevronRight size={22} className="text-[#f4d093]" />
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
