import React, { useMemo } from 'react';
import { StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import { Colors, radius, useColors } from '../theme';

interface PillProps {
  label: string;
  style?: StyleProp<ViewStyle>;
}

export default function Pill({ label, style }: PillProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={[styles.pill, style]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    pill: {
      backgroundColor: c.chipBg,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 3,
      alignSelf: 'flex-start',
    },
    label: {
      color: c.ink,
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 0.1,
    },
  });
