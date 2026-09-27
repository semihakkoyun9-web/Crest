import React, { useMemo } from 'react';
import { Note } from '../../db/schema';
import { useNoteStore } from '../../store/useNoteStore';
import { Trash2 } from 'lucide-react';
import { Haptics } from '../../utils/haptics';
import { getFontFamilyCSS } from '../../constants/typography';
import { sanitizeNoteContent } from '../../utils/sanitizeText';

interface StickyNoteProps {
  note: Note;
  onClick?: () => void;
}

export const StickyNote: React.FC<StickyNoteProps> = React.memo(({ note, onClick }) => {
  const { removeNote } = useNoteStore();
  
  const getNoteColor = (theme: string) => {
    switch (theme) {
      case 'yellow': return '#FCE473';
      case 'blue': return '#87CEFA';
      case 'green': return '#98FB98';
      case 'pink': return '#FFB6C1';
      case 'white': return '#F5F5F5';
      case 'leather': return '#8B5A2B';
      case 'gold': return '#FFD700';
      default: return '#FCE473';
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    Haptics.impactAsync('medium');
    removeNote(note.id);
  };

  const rotation = useMemo(() => {
    const seed = note.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return (seed % 8) - 4;
  }, [note.id]);

  const fontStyle = useMemo(() => ({
    fontFamily: getFontFamilyCSS(note.font_family),
    fontSize: note.font_size ? `${note.font_size}px` : '24px',
    fontWeight: note.is_bold ? 'bold' as const : 'normal' as const,
    fontStyle: note.is_italic ? 'italic' as const : 'normal' as const,
  }), [note.font_family, note.font_size, note.is_bold, note.is_italic]);

  const sanitizedContent = useMemo(() => sanitizeNoteContent(note.content), [note.content]);

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      className="relative p-3 md:p-4 rounded-md shadow-[0_5px_15px_rgba(0,0,0,0.25)] flex flex-col min-w-[110px] md:min-w-[140px] w-full max-w-[180px] aspect-square transform transition-transform group hover:scale-105 hover:z-20 cursor-pointer select-none will-change-transform"
      style={{
        backgroundColor: getNoteColor(note.color_theme),
        transform: `rotate(${rotation}deg) translateZ(0)`,
      }}
    >
      <div className="sticky-tape"></div>
      
      <div 
        className="leading-tight text-[#222] flex-1 overflow-hidden mt-2 whitespace-pre-wrap break-words"
        style={fontStyle}
        dangerouslySetInnerHTML={{ __html: sanitizedContent }}
      />
      
      <div className="flex justify-end mt-2 shrink-0">
          <button 
            onClick={handleDelete}
            className="p-1 text-[#222] opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity"
          >
            <Trash2 size={16} />
          </button>
      </div>
    </div>
  );
});
StickyNote.displayName = 'StickyNote';
