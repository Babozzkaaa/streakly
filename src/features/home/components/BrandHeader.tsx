import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../shared/theme';

interface BrandHeaderProps {
  dateLabel: string;
  archivedCount: number;
  onOpenArchived: () => void;
}

export default function BrandHeader({
  dateLabel,
  archivedCount,
  onOpenArchived,
}: BrandHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrapper, { paddingTop: insets.top + 14 }]}>
      <View style={styles.bar}>
        <Text style={styles.brand}>STREAKLY</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open archived goals"
          onPress={onOpenArchived}
          hitSlop={8}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        >
          <Ionicons name="archive-outline" size={15} color={colors.gray} />
          <Text style={styles.linkText}>
            {archivedCount > 0 ? `Archived (${archivedCount})` : 'Archived'}
          </Text>
        </Pressable>
      </View>
      <Text style={styles.date}>{dateLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingBottom: 4,
    backgroundColor: colors.bg,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 3.2,
  },
  link: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  linkText: {
    color: colors.gray,
    fontSize: 13,
    fontWeight: '600',
  },
  date: {
    color: colors.gray,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  pressed: {
    opacity: 0.6,
  },
});
