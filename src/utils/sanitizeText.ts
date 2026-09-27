import { HIGHLIGHT_COLORS } from '../constants/typography';

/**
 * Normalizes a color string (hex or rgb) to standard hex format for comparison
 */
const normalizeColor = (colorStr: string): string => {
  if (!colorStr) return '';
  const clean = colorStr.trim().toLowerCase();
  
  if (clean === 'transparent') return 'transparent';

  // Handle rgb(r, g, b) or rgba(r, g, b, a)
  const rgbMatch = clean.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(rgbMatch[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(rgbMatch[3], 10).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`.toLowerCase();
  }

  // Handle 3-digit hex
  if (/^#[0-9a-f]{3}$/i.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`.toLowerCase();
  }

  return clean;
};

// Set of allowed highlight hex colors from typography config
const ALLOWED_HIGHLIGHT_SET = new Set(
  HIGHLIGHT_COLORS.map(c => normalizeColor(c.color)).filter(c => c && c !== 'transparent')
);

export const isAllowedHighlightColor = (colorStr: string): boolean => {
  if (!colorStr) return false;
  const normalized = normalizeColor(colorStr);
  return ALLOWED_HIGHLIGHT_SET.has(normalized);
};

/**
 * Inserts pure plain text into the current cursor position of a contentEditable element.
 * Preserves newlines using <br> and avoids bringing any foreign HTML, styles, or backgrounds.
 */
export const insertPlainTextAtCursor = (text: string) => {
  if (!text) return;
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;

  const range = selection.getRangeAt(0);
  range.deleteContents();

  // Split lines by newline
  const lines = text.split(/\r\n|\r|\n/);
  const fragment = document.createDocumentFragment();

  lines.forEach((line, index) => {
    if (index > 0) {
      fragment.appendChild(document.createElement('br'));
    }
    if (line) {
      fragment.appendChild(document.createTextNode(line));
    }
  });

  const lastNode = fragment.lastChild || fragment.appendChild(document.createTextNode(''));
  range.insertNode(fragment);

  // Place cursor after inserted content
  const newRange = document.createRange();
  newRange.setStartAfter(lastNode);
  newRange.collapse(true);
  selection.removeAllRanges();
  selection.addRange(newRange);
};

/**
 * Sanitizes HTML content of a note:
 * - Strips any background-color or background style that is not in the allowed highlight colors list.
 * - Strips foreign container styling like borders, shadows, border-radius, margins, paddings.
 * - Leaves text, typography formats (bold, italic, underline, valid highlighters, font colors) intact.
 */
export const sanitizeNoteContent = (html: string): string => {
  if (!html) return '';
  
  // Quick pre-check: if it has no HTML tags, return as is
  if (!html.includes('<') && !html.includes('>')) {
    return html;
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const allElements = doc.body.querySelectorAll('*');
    allElements.forEach((el) => {
      const htmlEl = el as HTMLElement;

      // 1. Remove dangerous or unwanted tags (scripts, style, iframe, etc.)
      const tagName = htmlEl.tagName.toUpperCase();
      if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM'].includes(tagName)) {
        htmlEl.remove();
        return;
      }

      // 2. Clean inline styles
      if (htmlEl.style) {
        // Background check: only allow authorized highlighter colors
        const bgColor = htmlEl.style.backgroundColor;
        const bg = htmlEl.style.background;

        if (bgColor) {
          if (!isAllowedHighlightColor(bgColor)) {
            htmlEl.style.backgroundColor = '';
          }
        }

        if (bg) {
          if (!isAllowedHighlightColor(bg)) {
            htmlEl.style.background = '';
          }
        }

        // Clean out box-like artifacts (gray boxes often have borders, padding, shadows, border-radius)
        htmlEl.style.boxShadow = '';
        htmlEl.style.borderRadius = '';
        htmlEl.style.border = '';
        htmlEl.style.outline = '';
        htmlEl.style.margin = '';
        htmlEl.style.padding = '';

        // If style is now completely empty, remove style attribute
        if (!htmlEl.getAttribute('style') || htmlEl.getAttribute('style')?.trim() === '') {
          htmlEl.removeAttribute('style');
        }
      }

      // 3. Remove unwanted classes that might inject CSS backgrounds
      if (htmlEl.className) {
        htmlEl.removeAttribute('class');
      }
    });

    return doc.body.innerHTML;
  } catch (err) {
    console.error('Failed to sanitize note HTML:', err);
    return html;
  }
};
