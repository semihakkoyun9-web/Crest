export interface NotePaperTheme {
  id: string;
  labelKey: string;
  bg: string;
  bgLight: string;
  bgDark: string;
  fold: string;
  isDark?: boolean;
  rewardMinGoals?: number;
}

export const NOTE_PAPER_THEMES: NotePaperTheme[] = [
  { id: 'yellow', labelKey: 'notes.colorYellow', bg: '#F9E384', bgLight: '#FCF0B2', bgDark: '#EED160', fold: '#DFBE44' },
  { id: 'cream', labelKey: 'notes.colorCream', bg: '#F4E5C7', bgLight: '#FAF1DD', bgDark: '#E5CFA6', fold: '#D3B786' },
  { id: 'peach', labelKey: 'notes.colorPeach', bg: '#F9D1B7', bgLight: '#FCE2D1', bgDark: '#EEB996', fold: '#DE9F78' },
  { id: 'pink', labelKey: 'notes.colorPink', bg: '#F7C6D0', bgLight: '#FCDCE3', bgDark: '#EAAAB7', fold: '#D98E9D' },
  { id: 'lavender', labelKey: 'notes.colorLavender', bg: '#DFD0F6', bgLight: '#ECE3FB', bgDark: '#CAB5EA', fold: '#B399DC' },
  { id: 'blue', labelKey: 'notes.colorBlue', bg: '#BDE2F6', bgLight: '#D7EEFB', bgDark: '#9ECFE9', fold: '#81B9D8' },
  { id: 'mint', labelKey: 'notes.colorMint', bg: '#C2ECCE', bgLight: '#DAF5E2', bgDark: '#A3DCB4', fold: '#85C799' },
  { id: 'sage', labelKey: 'notes.colorSage', bg: '#D6DFC3', bgLight: '#E6ECD9', bgDark: '#C1CEAA', fold: '#A9B98E' },
  { id: 'kraft', labelKey: 'notes.colorKraft', bg: '#D8B789', bgLight: '#E5CBA5', bgDark: '#C6A06E', fold: '#B18854' },
  { id: 'white', labelKey: 'notes.colorWhite', bg: '#FAF7F0', bgLight: '#FFFFFF', bgDark: '#EDE7DA', fold: '#DAD1BE' },
  { id: 'leather', labelKey: 'notes.colorLeather', bg: '#7A4D28', bgLight: '#8E5B32', bgDark: '#633B1C', fold: '#4F2E14', isDark: true, rewardMinGoals: 3 },
  { id: 'gold', labelKey: 'notes.colorGold', bg: '#F2C94C', bgLight: '#F9DF7B', bgDark: '#DDA928', fold: '#C49018', rewardMinGoals: 10 },
];

export const getNoteTheme = (themeId?: string): NotePaperTheme => {
  return NOTE_PAPER_THEMES.find((t) => t.id === themeId) || NOTE_PAPER_THEMES[0];
};
