// theme.ts — shared colours for the dark purple/pink look.
// Older screens use the same values inline; new screens import from here.

export const colors = {
  bg: '#0f0b16',          // app background
  card: '#1c1528',        // cards / panels
  cardBorder: 'rgba(255,255,255,0.08)',
  input: 'rgba(255,255,255,0.06)',

  purple: '#c084fc',      // primary accent
  purpleSoft: 'rgba(192,132,252,0.15)',
  pink: '#f472b6',        // secondary accent
  pinkSoft: 'rgba(244,114,182,0.15)',

  text: '#ffffff',
  textMuted: 'rgba(255,255,255,0.5)',
  textFaint: 'rgba(255,255,255,0.3)',

  warning: '#fbbf24',
  danger: '#f87171',
  info: '#60a5fa',
};

export const radius = { sm: 10, md: 16, lg: 22 };
