import React, { useMemo, useRef, useState, useLayoutEffect } from 'react';
import { Note } from '../../db/schema';
import { useNoteStore } from '../../store/useNoteStore';
import { Trash2, Pin } from 'lucide-react';
import { Haptics } from '../../utils/haptics';
import { getFontFamilyCSS } from '../../constants/typography';
import { sanitizeNoteContent } from '../../utils/sanitizeText';
import { t } from '../../locales';
import { askConfirm } from '../../store/useFeedbackStore';
import { getNoteTheme } from '../../constants/noteThemes';

interface StickyNoteProps {
  note: Note;
  onClick?: () => void;
}

export const StickyNote: React.FC<StickyNoteProps> = React.memo(({ note, onClick }) => {
  const { removeNote } = useNoteStore();
  const contentRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  const theme = getNoteTheme(note.color_theme);
  const isDarkTheme = !!theme.isDark;

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const ok = await askConfirm({
      title: t('notes.deleteNote'),
      message: t('notes.deleteConfirm'),
      confirmLabel: t('app.delete'),
      danger: true,
    });
    if (ok) {
      Haptics.impactAsync('medium');
      removeNote(note.id);
    }
  };

  const rotation = useMemo(() => {
    const seed = note.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return ((seed % 7) - 3) * 0.85;
  }, [note.id]);

  const effectiveFontSize = note.font_size || 24;
  const maxLines = effectiveFontSize >= 24 ? 3 : effectiveFontSize >= 19 ? 4 : 5;

  const fontStyle = useMemo<React.CSSProperties>(() => ({
    fontFamily: getFontFamilyCSS(note.font_family),
    fontSize: `${effectiveFontSize}px`,
    fontWeight: note.is_bold ? 'bold' : 'normal',
    fontStyle: note.is_italic ? 'italic' : 'normal',
    display: '-webkit-box',
    WebkitBoxOrient: 'vertical',
    WebkitLineClamp: maxLines,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  }), [note.font_family, effectiveFontSize, note.is_bold, note.is_italic, maxLines]);

  const sanitizedContent = useMemo(() => sanitizeNoteContent(note.content), [note.content]);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    setIsOverflowing(el.scrollHeight > el.clientHeight + 2);
  }, [sanitizedContent, effectiveFontSize, maxLines]);

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      className="sticky-note-paper p-3.5 md:p-4 rounded-[3px] rounded-br-[14px] flex flex-col min-w-[110px] md:min-w-[140px] w-full max-w-[180px] aspect-square transform transition-transform group hover:scale-[1.04] hover:z-20 cursor-pointer select-none will-change-transform border border-black/10"
      style={{
        background: `linear-gradient(155deg, ${theme.bgLight} 0%, ${theme.bg} 56%, ${theme.bgDark} 100%)`,
        transform: `rotate(${rotation}deg) translateZ(0)`,
      }}
    >
      {/* Translucent Matte Masking Tape */}
      <div className="sticky-tape"></div>

      {/* Pinned Brass Indicator */}
      {note.is_pinned && (
        <div
          className="absolute top-2 right-2 z-20 w-5 h-5 rounded-full bg-[#3B2818] border border-[#f4d093] text-[#f4d093] flex items-center justify-center shadow-md"
          title={t('notes.pinned')}
        >
          <Pin size={10} className="fill-[#f4d093]" />
        </div>
      )}

      {/* Subtle Curled Paper Bottom-Right Corner (Dog-ear) */}
      <div
        className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 rounded-tl-[4px] z-10"
        style={{
          background: `linear-gradient(135deg, ${theme.fold} 48%, rgba(44,30,22,0.16) 52%, transparent 56%)`,
          boxShadow: '-1px -1px 2px rgba(44,30,22,0.12)',
        }}
      />

      {/* Clamped Note Content (never slices characters mid-line) */}
      <div className="relative z-10 flex-1 overflow-hidden mt-2">
        <div
          ref={contentRef}
          className={`leading-[1.28] whitespace-pre-wrap break-words ${isDarkTheme ? 'text-[#FAF4E6]' : 'text-[#241811]'}`}
          style={fontStyle}
          dangerouslySetInnerHTML={{ __html: sanitizedContent }}
        />
      </div>

      {/* Bottom Row: Tag / Ellipsis indicator on overflow + Delete button */}
      <div className="relative z-10 flex items-center justify-between gap-1 mt-1 pt-0.5 shrink-0 pr-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {note.tag && (
            <span
              className={`text-[9px] font-crest font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md truncate max-w-[78px] ${
                isDarkTheme
                  ? 'bg-black/30 text-[#f4d093] border border-[#f4d093]/25'
                  : 'bg-[#3B2818]/12 text-[#3B2818] border border-[#3B2818]/15'
              }`}
            >
              #{note.tag}
            </span>
          )}
          {isOverflowing && (
            <span
              className={`text-sm font-bold tracking-[0.15em] leading-none select-none shrink-0 ${
                isDarkTheme ? 'text-[#FAF4E6]/80' : 'text-[#3B2818]/75'
              }`}
            >
              ....
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleDelete}
          title={t('notes.deleteNote')}
          aria-label={t('notes.deleteNote')}
          className={`p-1 rounded-md opacity-60 md:opacity-0 md:group-hover:opacity-75 hover:!opacity-100 transition-opacity cursor-pointer ${
            isDarkTheme ? 'text-[#FAF4E6] hover:bg-black/20' : 'text-[#2C1E16] hover:bg-black/10'
          }`}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
});
StickyNote.displayName = 'StickyNote';
