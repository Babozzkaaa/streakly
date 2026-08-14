import React from 'react';
import { StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import { colors, radius } from '../theme';

interface PillProps {
  label: string;
  style?: StyleProp<ViewStyle>;
}

export default function Pill({ label, style }: PillProps) {
  return (
    <View style={[styles.pill, style]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: colors.chipBg,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  label: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});
