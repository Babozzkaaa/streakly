import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, radius, useColors } from '../../../shared/theme';

interface FabProps {
  label: string;
  onPress: () => void;
}

export default function Fab({ label, onPress }: FabProps) {
  const insets = useSafeAreaInsets();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.fab,
        { bottom: insets.bottom + 20 },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name="add" size={20} color={c.onInk} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    fab: {
      position: 'absolute',
      right: 20,
      minWidth: 48,
      minHeight: 50,
      flexDirection: 'row',
      gap: 6,
      paddingHorizontal: 18,
      borderRadius: radius.pill,
      backgroundColor: c.ink,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: c.ink,
      shadowOpacity: 0.2,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 6,
    },
    label: {
      color: c.onInk,
      fontSize: 15,
      fontWeight: '700',
    },
    pressed: {
      opacity: 0.85,
    },
  });
