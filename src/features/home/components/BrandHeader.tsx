import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, useColors } from '../../../shared/theme';

interface BrandHeaderProps {
  dateLabel: string;
  archivedCount: number;
  reminderOn: boolean;
  onOpenArchived: () => void;
  onOpenReminder: () => void;
  onExport: () => void;
  onImport: () => void;
}

export default function BrandHeader({
  dateLabel,
  archivedCount,
  reminderOn,
  onOpenArchived,
  onOpenReminder,
  onExport,
  onImport,
}: BrandHeaderProps) {
  const insets = useSafeAreaInsets();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={[styles.wrapper, { paddingTop: insets.top + 14 }]}>
      <View style={styles.bar}>
        <Text style={styles.brand}>STREAKLY</Text>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Export backup"
            onPress={onExport}
            hitSlop={8}
          >
            <Ionicons name="share-outline" size={17} color={c.gray} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Import backup"
            onPress={onImport}
            hitSlop={8}
          >
            <Ionicons name="download-outline" size={17} color={c.gray} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Daily reminder"
            onPress={onOpenReminder}
            hitSlop={8}
          >
            <Ionicons
              name={reminderOn ? 'notifications' : 'notifications-outline'}
              size={17}
              color={reminderOn ? c.ink : c.gray}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open archived goals"
            onPress={onOpenArchived}
            hitSlop={8}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Ionicons name="archive-outline" size={15} color={c.gray} />
            <Text style={styles.linkText}>
              {archivedCount > 0 ? `Archived (${archivedCount})` : 'Archived'}
            </Text>
          </Pressable>
        </View>
      </View>
      <Text style={styles.date}>{dateLabel}</Text>
    </View>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    wrapper: {
      paddingBottom: 4,
      backgroundColor: c.bg,
    },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    brand: {
      color: c.ink,
      fontSize: 16,
      fontWeight: '800',
      letterSpacing: 3.2,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    link: {
      minHeight: 32,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    linkText: {
      color: c.gray,
      fontSize: 13,
      fontWeight: '600',
    },
    date: {
      color: c.gray,
      fontSize: 13,
      fontWeight: '600',
      marginTop: 4,
    },
    pressed: {
      opacity: 0.6,
    },
  });
