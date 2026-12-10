import React, { createContext, useContext } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';

export const trackerFonts = {
  Outfit600: require('../../../assets/fonts/Outfit_600SemiBold.ttf'),
  Outfit700: require('../../../assets/fonts/Outfit_700Bold.ttf'),
  Outfit800: require('../../../assets/fonts/Outfit_800ExtraBold.ttf'),
  Jakarta400: require('../../../assets/fonts/PlusJakartaSans_400Regular.ttf'),
  Jakarta500: require('../../../assets/fonts/PlusJakartaSans_500Medium.ttf'),
  Jakarta600: require('../../../assets/fonts/PlusJakartaSans_600SemiBold.ttf'),
  Jakarta700: require('../../../assets/fonts/PlusJakartaSans_700Bold.ttf'),
};

export const TrackerFontsReady = createContext(false);
type Face = 'display' | 'body';

function fontStyle(style: TextStyle | null | undefined, face: Face): TextStyle | undefined {
  if (style?.fontFamily) return undefined;
  const weight = style?.fontWeight === 'bold' ? 700 : Number(style?.fontWeight) || 400;
  const fontFamily =
    face === 'display'
      ? weight >= 800
        ? 'Outfit800'
        : weight >= 700
          ? 'Outfit700'
          : 'Outfit600'
      : weight >= 700
        ? 'Jakarta700'
        : weight >= 600
          ? 'Jakarta600'
          : weight >= 500
            ? 'Jakarta500'
            : 'Jakarta400';
  return { fontFamily, fontWeight: 'normal' };
}

export default function TrackerText({ face = 'body', style, ...props }: TextProps & { face?: Face }) {
  const fontsReady = useContext(TrackerFontsReady);
  return <Text {...props} style={[style, fontsReady && fontStyle(StyleSheet.flatten(style), face)]} />;
}

export function TrackerInput({ style, ...props }: TextInputProps) {
  const fontsReady = useContext(TrackerFontsReady);
  return (
    <TextInput {...props} style={[style, fontsReady && fontStyle(StyleSheet.flatten(style), 'body')]} />
  );
}
