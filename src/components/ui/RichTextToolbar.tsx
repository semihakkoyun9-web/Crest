import React, { useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Palette,
  Highlighter,
  Minus,
  Plus,
  AlignLeft,
  AlignCenter,
  AlignRight,
  CalendarClock,
  RemoveFormatting,
} from 'lucide-react';
import {
  FONT_FAMILIES,
  INK_COLORS,
  HIGHLIGHT_COLORS,
  FONT_SIZE_CONFIG,
} from '../../constants/typography';
import { t } from '../../locales';
import { Haptics } from '../../utils/haptics';

export interface RichTextToolbarProps {
  fontFamily: string;
  onFontFamilyChange: (fontFamily: string) => void;
  fontSize?: number;
  onFontSizeChange?: (fontSize: number) => void;
  onFormatApply?: (command: string, value?: string) => void;
  showAlignment?: boolean;
  showFontSize?: boolean;
  className?: string;
}

export const RichTextToolbar: React.FC<RichTextToolbarProps> = ({
  fontFamily,
  onFontFamilyChange,
  fontSize,
  onFontSizeChange,
  onFormatApply,
  showAlignment = false,
  showFontSize = true,
  className = '',
}) => {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showHighlighterPicker, setShowHighlighterPicker] = useState(false);

  const applyFormat = (command: string, value?: string) => {
    Haptics.impactAsync('light');
    if (onFormatApply) {
      onFormatApply(command, value);
    } else {
      document.execCommand(command, false, value);
    }
  };

  const handleInsertTimestamp = () => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    applyFormat('insertText', `${dd}.${mm}.${yyyy} (${hh}:${min}) `);
  };

  return (
    <div className={`bg-[#E4D4B5] p-2 rounded-xl border border-[#8B5A2B]/40 shadow-inner space-y-1.5 ${className}`}>
      {/* Row 1: Formatting, Lists, Colors, Alignment, Timestamp, Clear */}
      <div className="flex items-center gap-0.5 flex-wrap">
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); applyFormat('bold'); }}
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
          title={t('toolbar.bold')}
        >
          <Bold size={15} />
        </button>

        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); applyFormat('italic'); }}
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
          title={t('toolbar.italic')}
        >
          <Italic size={15} />
        </button>

        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); applyFormat('underline'); }}
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
          title={t('toolbar.underline')}
        >
          <Underline size={15} />
        </button>

        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); applyFormat('strikeThrough'); }}
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
          title={t('toolbar.strikethrough')}
        >
          <Strikethrough size={15} />
        </button>

        <div className="w-px h-4 bg-[#8B5A2B]/35 mx-1" />

        {/* Bullet & Numbered Lists */}
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); applyFormat('insertUnorderedList'); }}
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
          title={t('toolbar.bulletList')}
        >
          <List size={15} />
        </button>

        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); applyFormat('insertOrderedList'); }}
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
          title={t('toolbar.numberedList')}
        >
          <ListOrdered size={15} />
        </button>

        <div className="w-px h-4 bg-[#8B5A2B]/35 mx-1" />

        {/* Ink Color Picker */}
        <div className="relative">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              setShowColorPicker(!showColorPicker);
              setShowHighlighterPicker(false);
            }}
            className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] flex items-center transition-colors cursor-pointer"
            title={t('toolbar.color')}
          >
            <Palette size={15} />
          </button>

          {showColorPicker && (
            <div className="absolute top-9 left-0 z-50 bg-[#FAF4E6] p-2 rounded-xl border-2 border-[#8B5A2B] shadow-2xl flex gap-1.5 animate-fade-in">
              {INK_COLORS.map((c) => (
                <button
                  key={c.color}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyFormat('foreColor', c.color);
                    setShowColorPicker(false);
                  }}
                  className="w-5 h-5 rounded-full border border-black/30 hover:scale-115 transition-transform shadow-sm cursor-pointer"
                  style={{ backgroundColor: c.color }}
                  title={c.label}
                />
              ))}
            </div>
          )}
        </div>

        {/* Highlighter Picker */}
        <div className="relative">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              setShowHighlighterPicker(!showHighlighterPicker);
              setShowColorPicker(false);
            }}
            className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] flex items-center transition-colors cursor-pointer"
            title={t('toolbar.highlighter')}
          >
            <Highlighter size={15} />
          </button>

          {showHighlighterPicker && (
            <div className="absolute top-9 left-0 z-50 bg-[#FAF4E6] p-2 rounded-xl border-2 border-[#8B5A2B] shadow-2xl flex gap-1.5 animate-fade-in">
              {HIGHLIGHT_COLORS.map((c) => (
                <button
                  key={c.color}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyFormat('hiliteColor', c.color);
                    setShowHighlighterPicker(false);
                  }}
                  className="w-5 h-5 rounded-full border border-black/30 hover:scale-115 transition-transform shadow-sm cursor-pointer"
                  style={{ backgroundColor: c.color === 'transparent' ? '#EAEAEA' : c.color }}
                  title={c.label}
                />
              ))}
            </div>
          )}
        </div>

        {showAlignment && (
          <>
            <div className="w-px h-4 bg-[#8B5A2B]/35 mx-1" />
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); applyFormat('justifyLeft'); }}
              className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
              title={t('toolbar.alignLeft')}
            >
              <AlignLeft size={15} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); applyFormat('justifyCenter'); }}
              className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
              title={t('toolbar.alignCenter')}
            >
              <AlignCenter size={15} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); applyFormat('justifyRight'); }}
              className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
              title={t('toolbar.alignRight')}
            >
              <AlignRight size={15} />
            </button>
          </>
        )}

        <div className="w-px h-4 bg-[#8B5A2B]/35 mx-1" />

        {/* Insert Date & Time Stamp */}
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); handleInsertTimestamp(); }}
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
          title={t('toolbar.insertDate')}
        >
          <CalendarClock size={15} />
        </button>

        {/* Clear Formatting */}
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); applyFormat('removeFormat'); }}
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors cursor-pointer"
          title={t('toolbar.clearFormat')}
        >
          <RemoveFormatting size={15} />
        </button>
      </div>

      {/* Row 2: Font Family & Font Size */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#8B5A2B]/20">
        <select
          value={fontFamily}
          onChange={(e) => onFontFamilyChange(e.target.value)}
          className="bg-[#FAF4E6] text-[#2C1E16] border border-[#8B5A2B]/50 rounded-lg px-2 py-1 focus:outline-none text-xs font-bold cursor-pointer max-w-[175px] truncate"
        >
          {FONT_FAMILIES.map((font) => (
            <option key={font.id} value={font.id}>
              {t(font.nameKey) !== font.nameKey ? t(font.nameKey) : font.previewName}
            </option>
          ))}
        </select>

        {showFontSize && fontSize !== undefined && onFontSizeChange && (
          <div className="flex items-center gap-1.5 bg-[#FAF4E6] border border-[#8B5A2B]/50 rounded-full px-2 py-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onFontSizeChange(Math.max(FONT_SIZE_CONFIG.MIN, fontSize - FONT_SIZE_CONFIG.STEP))}
              className="text-[#3B2818] hover:text-[#8C3123] p-0.5 active:scale-90 transition-transform cursor-pointer"
            >
              <Minus size={12} />
            </button>
            <span className="font-mono text-xs text-[#3B2818] font-bold w-5 text-center select-none">
              {fontSize}
            </span>
            <button
              type="button"
              onClick={() => onFontSizeChange(Math.min(FONT_SIZE_CONFIG.MAX, fontSize + FONT_SIZE_CONFIG.STEP))}
              className="text-[#3B2818] hover:text-[#8C3123] p-0.5 active:scale-90 transition-transform cursor-pointer"
            >
              <Plus size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
