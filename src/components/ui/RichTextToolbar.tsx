import React, { useState } from 'react';
import { 
  Bold, 
  Italic, 
  Underline, 
  Palette, 
  Highlighter, 
  Minus, 
  Plus, 
  AlignLeft, 
  AlignCenter 
} from 'lucide-react';
import { 
  FONT_FAMILIES, 
  INK_COLORS, 
  HIGHLIGHT_COLORS, 
  FONT_SIZE_CONFIG 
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

  return (
    <div className={`flex items-center gap-1 bg-[#E4D4B5] p-2 rounded-xl border border-[#8B5A2B]/40 shadow-inner flex-wrap ${className}`}>
      {/* Bold */}
      <button 
        type="button"
        onMouseDown={(e) => { e.preventDefault(); applyFormat('bold'); }}
        className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] font-bold transition-colors"
        title={t('toolbar.bold')}
      >
        <Bold size={16} />
      </button>

      {/* Italic */}
      <button 
        type="button"
        onMouseDown={(e) => { e.preventDefault(); applyFormat('italic'); }}
        className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors"
        title={t('toolbar.italic')}
      >
        <Italic size={16} />
      </button>

      {/* Underline */}
      <button 
        type="button"
        onMouseDown={(e) => { e.preventDefault(); applyFormat('underline'); }}
        className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors"
        title={t('toolbar.underline')}
      >
        <Underline size={16} />
      </button>

      <div className="w-px h-4 bg-[#8B5A2B]/40 mx-1"></div>

      {/* Font Color Picker */}
      <div className="relative">
        <button 
          type="button"
          onMouseDown={(e) => { 
            e.preventDefault(); 
            setShowColorPicker(!showColorPicker); 
            setShowHighlighterPicker(false); 
          }}
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] flex items-center transition-colors"
          title={t('toolbar.color')}
        >
          <Palette size={16} />
        </button>

        {showColorPicker && (
          <div className="absolute top-9 left-0 z-50 bg-[#FAF4E6] p-2 rounded-xl border-2 border-[#8B5A2B] shadow-2xl flex gap-1.5 animate-fade-in">
            {INK_COLORS.map(c => (
              <button
                key={c.color}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyFormat('foreColor', c.color);
                  setShowColorPicker(false);
                }}
                className="w-5 h-5 rounded-full border border-black/30 hover:scale-125 transition-transform shadow-sm"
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
          className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] flex items-center transition-colors"
          title={t('toolbar.highlighter')}
        >
          <Highlighter size={16} />
        </button>

        {showHighlighterPicker && (
          <div className="absolute top-9 left-0 z-50 bg-[#FAF4E6] p-2 rounded-xl border-2 border-[#8B5A2B] shadow-2xl flex gap-1.5 animate-fade-in">
            {HIGHLIGHT_COLORS.map(c => (
              <button
                key={c.color}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyFormat('hiliteColor', c.color);
                  setShowHighlighterPicker(false);
                }}
                className="w-5 h-5 rounded-full border border-black/30 hover:scale-125 transition-transform shadow-sm"
                style={{ backgroundColor: c.color === 'transparent' ? '#EAEAEA' : c.color }}
                title={c.label}
              />
            ))}
          </div>
        )}
      </div>

      {showAlignment && (
        <>
          <div className="w-px h-4 bg-[#8B5A2B]/40 mx-1"></div>
          <button 
            type="button"
            onMouseDown={(e) => { e.preventDefault(); applyFormat('justifyLeft'); }}
            className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors"
            title={t('toolbar.alignLeft')}
          >
            <AlignLeft size={16} />
          </button>
          <button 
            type="button"
            onMouseDown={(e) => { e.preventDefault(); applyFormat('justifyCenter'); }}
            className="p-1.5 hover:bg-[#D4C5A5] active:bg-[#B8A381] rounded-lg text-[#3B2818] transition-colors"
            title={t('toolbar.alignCenter')}
          >
            <AlignCenter size={16} />
          </button>
        </>
      )}

      <div className="w-px h-4 bg-[#8B5A2B]/40 mx-1"></div>

      {/* Font Family Selector */}
      <select 
        value={fontFamily} 
        onChange={(e) => onFontFamilyChange(e.target.value)}
        className="bg-[#FAF4E6] text-[#2C1E16] border border-[#8B5A2B]/50 rounded-lg px-2 py-1 focus:outline-none text-xs font-bold cursor-pointer max-w-[150px] truncate"
      >
        {FONT_FAMILIES.map(font => (
          <option key={font.id} value={font.id}>
            {t(font.nameKey) !== font.nameKey ? t(font.nameKey) : font.previewName}
          </option>
        ))}
      </select>

      <div className="flex-1"></div>

      {/* Font Size Adjuster */}
      {showFontSize && fontSize !== undefined && onFontSizeChange && (
        <div className="flex items-center gap-1.5 bg-[#FAF4E6] border border-[#8B5A2B]/50 rounded-full px-2 py-0.5">
          <button 
            type="button" 
            onClick={() => onFontSizeChange(Math.max(FONT_SIZE_CONFIG.MIN, fontSize - FONT_SIZE_CONFIG.STEP))} 
            className="text-[#3B2818] hover:text-[#8C3123] p-0.5 active:scale-90 transition-transform"
          >
            <Minus size={12} />
          </button>
          <span className="font-mono text-xs text-[#3B2818] font-bold w-5 text-center select-none">
            {fontSize}
          </span>
          <button 
            type="button" 
            onClick={() => onFontSizeChange(Math.min(FONT_SIZE_CONFIG.MAX, fontSize + FONT_SIZE_CONFIG.STEP))} 
            className="text-[#3B2818] hover:text-[#8C3123] p-0.5 active:scale-90 transition-transform"
          >
            <Plus size={12} />
          </button>
        </div>
      )}
    </div>
  );
};
