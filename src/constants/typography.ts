export interface FontFamilyOption {
  id: string;
  nameKey: string;
  cssFamily: string;
  previewName: string;
}

export interface ColorOption {
  label: string;
  color: string;
}

export const FONT_FAMILIES: FontFamilyOption[] = [
  {
    id: 'handwriting',
    nameKey: 'toolbar.handwriting',
    cssFamily: "'Caveat', cursive",
    previewName: '✍️ El Yazısı (Caveat)',
  },
  {
    id: 'cursive',
    nameKey: 'toolbar.calligraphy',
    cssFamily: "'Dancing Script', cursive",
    previewName: '🖋️ Kaligrafi (Dancing)',
  },
  {
    id: 'typewriter',
    nameKey: 'toolbar.typewriter',
    cssFamily: "'Special Elite', monospace",
    previewName: '📠 Daktilo (Vintage)',
  },
  {
    id: 'serif',
    nameKey: 'toolbar.classic',
    cssFamily: "'Playfair Display', Georgia, serif",
    previewName: '📜 Klasik Roman (Serif)',
  },
  {
    id: 'gothic',
    nameKey: 'toolbar.gothic',
    cssFamily: "'MedievalSharp', cursive",
    previewName: '🏰 Gotik / Antik',
  },
  {
    id: 'sans',
    nameKey: 'toolbar.modern',
    cssFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    previewName: '🔤 Modern (Sans)',
  },
];

export const INK_COLORS: ColorOption[] = [
  { label: 'Espresso', color: '#2C1E16' },
  { label: 'Kızıl / Mühür', color: '#8C3123' },
  { label: 'Koyu Lacivert', color: '#1A365D' },
  { label: 'Zümrüt Yeşil', color: '#1B4332' },
  { label: 'Altın Kahve', color: '#8B5A2B' },
  { label: 'Gece Siyahı', color: '#111111' },
  { label: 'Kraliyet Moru', color: '#4A154B' },
];

export const HIGHLIGHT_COLORS: ColorOption[] = [
  { label: 'Şeffaf', color: 'transparent' },
  { label: 'Pastel Sarı', color: '#FFF3B0' },
  { label: 'Pastel Yeşil', color: '#D8F3DC' },
  { label: 'Pastel Pembe', color: '#FDE2E4' },
  { label: 'Pastel Mavi', color: '#E0FAFF' },
  { label: 'Pastel Turuncu', color: '#FFE5D9' },
  { label: 'Pastel Lavanta', color: '#E8D7F1' },
];

export const FONT_SIZE_CONFIG = {
  MIN: 14,
  MAX: 44,
  DEFAULT: 22,
  STEP: 2,
};

/**
 * Returns the CSS font-family string for a given font ID with a fallback to Caveat
 */
export const getFontFamilyCSS = (fontId?: string | null): string => {
  if (!fontId) return "'Caveat', cursive";
  const found = FONT_FAMILIES.find(f => f.id === fontId);
  return found ? found.cssFamily : "'Caveat', cursive";
};
