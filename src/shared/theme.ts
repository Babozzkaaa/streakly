import type { TrackerColor } from './tracker';

export const colors = {
  bg: '#10151B',
  card: '#191F27',
  surface: '#222B35',
  surfaceHover: '#2C3744',
  inset: '#121820',
  nav: '#141B23',
  ink: '#F3F5F7',
  gray: '#A5B2C1',
  border: 'rgba(255, 255, 255, 0.085)',
  outline: 'rgba(255, 255, 255, 0.16)',
  strongOutline: 'rgba(255, 255, 255, 0.28)',
  blueSoft: 'rgba(59, 130, 246, 0.13)',
  blueRing: 'rgba(96, 165, 250, 0.34)',
  inverse: '#0B0E11',
  progress: '#95C0FF',
  mint: '#B6E4C7',
  dangerSoft: 'rgba(248, 113, 113, 0.14)',
  dangerBorder: 'rgba(248, 113, 113, 0.35)',
  dangerText: '#FCA5A5',
  dangerSolid: '#DC2626',
  weekend: '#EAB367',
  chipBg: '#222B35',
  white: '#FFFFFF',
  muted: '#B7C2CF',
  placeholder: '#A5B2C1',
  destructive: '#F87171',
  success: '#34D399',
  blue: '#2563EB',
  sky: '#8BB8FF',
  amber: '#F5B82E',
  emerald: '#34D399',
  coral: '#FB923C',
};

export const trackerPalette: Record<TrackerColor, string> = {
  amber: colors.amber,
  emerald: colors.emerald,
  coral: colors.coral,
  sky: '#60A5FA',
  rose: '#FB7185',
  teal: '#2DD4BF',
};

export const trackerPaletteTokens: Record<
  TrackerColor,
  { color: string; soft: string; border: string; ring: string; empty: string }
> = {
  amber: {
    color: '#F5B82E',
    soft: 'rgba(245, 184, 46, 0.16)',
    border: 'rgba(245, 184, 46, 0.34)',
    ring: 'rgba(245, 184, 46, 0.32)',
    empty: 'rgba(245, 184, 46, 0.12)',
  },
  emerald: {
    color: '#34D399',
    soft: 'rgba(52, 211, 153, 0.16)',
    border: 'rgba(52, 211, 153, 0.34)',
    ring: 'rgba(52, 211, 153, 0.32)',
    empty: 'rgba(52, 211, 153, 0.12)',
  },
  coral: {
    color: '#FB923C',
    soft: 'rgba(251, 146, 60, 0.16)',
    border: 'rgba(251, 146, 60, 0.34)',
    ring: 'rgba(251, 146, 60, 0.32)',
    empty: 'rgba(251, 146, 60, 0.12)',
  },
  sky: {
    color: '#60A5FA',
    soft: 'rgba(96, 165, 250, 0.16)',
    border: 'rgba(96, 165, 250, 0.34)',
    ring: 'rgba(96, 165, 250, 0.32)',
    empty: 'rgba(96, 165, 250, 0.12)',
  },
  rose: {
    color: '#FB7185',
    soft: 'rgba(251, 113, 133, 0.16)',
    border: 'rgba(251, 113, 133, 0.34)',
    ring: 'rgba(251, 113, 133, 0.32)',
    empty: 'rgba(251, 113, 133, 0.12)',
  },
  teal: {
    color: '#2DD4BF',
    soft: 'rgba(45, 212, 191, 0.16)',
    border: 'rgba(45, 212, 191, 0.34)',
    ring: 'rgba(45, 212, 191, 0.32)',
    empty: 'rgba(45, 212, 191, 0.12)',
  },
};

export const radius = { card: 20, pill: 999 };
