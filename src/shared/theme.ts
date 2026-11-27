import { useColorScheme } from 'react-native';

export const lightColors = {
  bg: '#FFFFFF',
  ink: '#101213',
  gray: '#8A8F94',
  border: '#E5E5E5',
  chipBg: '#F1F1F1',
  surface: '#FFFFFF',
  onInk: '#FFFFFF',
  muted: '#55595E',
  placeholder: '#C9CCCF',
  destructive: '#C0392B',
  success: '#2E7D32',
  slip: '#C0392B',
};

export const darkColors = {
  bg: '#0E1011',
  ink: '#F2F4F5',
  gray: '#8A8F94',
  border: '#2A2E31',
  chipBg: '#22262A',
  surface: '#191C1E',
  onInk: '#0E1011',
  muted: '#A8ADB2',
  placeholder: '#4A4F54',
  destructive: '#E57468',
  success: '#6FCF77',
  slip: '#E57468',
};

export type Colors = typeof lightColors;

export const radius = { card: 20, pill: 999 };

export function useColors(): Colors {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkColors : lightColors;
}
