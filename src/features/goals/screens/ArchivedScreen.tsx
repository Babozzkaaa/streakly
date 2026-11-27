import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, radius, useColors } from '../../../shared/theme';
import { useToday } from '../../../shared/hooks/useToday';
import { useGoals } from '../hooks/useGoals';
import { daysLeft, endDate } from '../../../lib/streak';
import { formatShortDate } from '../../../lib/formatDay';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import AppBar from '../../../shared/ui/AppBar';
import ConfirmModal from '../../../shared/ui/ConfirmModal';
import type { Goal } from '../../../shared/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Archived'>;

export default function ArchivedScreen({ navigation }: Props) {
  const today = useToday();
  const { archived, loading, restore, remove } = useGoals();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canRestore = (goal: Goal) =>
    goal.status === 'archived' && daysLeft(goal, today) > 0;

  const handleRestore = async (goal: Goal) => {
    if (restoringId !== null) {
      return;
    }
    setRestoringId(goal.id);
    try {
      await restore(goal.id);
    } finally {
      setRestoringId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (deleteTarget === null || deleting) {
      return;
    }
    setDeleting(true);
    try {
      await remove(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppBar title="Archived" onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={c.ink} />
        </View>
      ) : archived.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="archive-outline" size={32} color={c.placeholder} />
          <Text style={styles.emptyText}>
            No archived goals yet. Finished and archived goals land here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={archived}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const restoreEligible = canRestore(item);
            return (
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  navigation.navigate('GoalDetail', {
                    goalId: item.id,
                    readOnly: true,
                  })
                }
                style={({ pressed }) => [styles.card, pressed && styles.pressed]}
              >
                <View style={styles.titleRow}>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      item.status === 'done' && styles.badgeDone,
                    ]}
                  >
                    <Ionicons
                      name={item.status === 'done' ? 'trophy' : 'archive'}
                      size={11}
                      color={item.status === 'done' ? c.success : c.gray}
                    />
                    <Text
                      style={[
                        styles.badgeText,
                        item.status === 'done' && styles.badgeTextDone,
                      ]}
                    >
                      {item.status === 'done' ? 'Completed' : 'Archived'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.meta}>
                  {formatShortDate(item.started_at)} –{' '}
                  {formatShortDate(endDate(item))} · {item.duration_days} days
                </Text>
                <Text style={styles.meta}>
                  {item.restarted_count > 0
                    ? `Restarted ${item.restarted_count}×`
                    : 'Never restarted'}
                  {item.archived_at !== null
                    ? ` · ${formatShortDate(item.archived_at.slice(0, 10))}`
                    : ''}
                </Text>

                {item.status === 'archived' && !restoreEligible ? (
                  <Text style={styles.notRestorable}>
                    This goal’s window has passed — restart it from Goal Detail
                    instead.
                  </Text>
                ) : null}

                <View style={styles.actions}>
                  {restoreEligible ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => handleRestore(item)}
                      disabled={restoringId === item.id}
                      hitSlop={6}
                      style={({ pressed }) => [
                        styles.actionLink,
                        pressed && styles.pressedLink,
                      ]}
                    >
                      <Ionicons name="refresh" size={15} color={c.ink} />
                      <Text style={styles.actionText}>
                        {restoringId === item.id ? 'Restoring…' : 'Restore'}
                      </Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setDeleteTarget(item)}
                    hitSlop={6}
                    style={({ pressed }) => [
                      styles.actionLink,
                      pressed && styles.pressedLink,
                    ]}
                  >
                    <Ionicons name="trash-outline" size={15} color={c.destructive} />
                    <Text style={[styles.actionText, styles.deleteText]}>
                      Delete
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      <ConfirmModal
        visible={deleteTarget !== null}
        title="Permanently delete this goal?"
        body="This removes the goal and all of its check-ins for good. This cannot be undone."
        confirmLabel="Delete"
        busy={deleting}
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </View>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.bg,
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 48,
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
    },
    emptyText: {
      color: c.gray,
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      marginTop: 12,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: c.chipBg,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    badgeDone: {
      backgroundColor: '#E8F3E9',
    },
    badgeText: {
      color: c.gray,
      fontSize: 11,
      fontWeight: '700',
    },
    badgeTextDone: {
      color: c.success,
    },
    card: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radius.card,
      padding: 16,
      marginBottom: 12,
    },
    title: {
      flex: 1,
      color: c.ink,
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 20,
    },
    meta: {
      color: c.gray,
      fontSize: 12,
      marginTop: 4,
    },
    notRestorable: {
      color: c.gray,
      fontSize: 12,
      fontStyle: 'italic',
      marginTop: 8,
    },
    actions: {
      flexDirection: 'row',
      gap: 16,
      marginTop: 10,
    },
    actionLink: {
      minHeight: 32,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    actionText: {
      color: c.ink,
      fontSize: 13,
      fontWeight: '600',
    },
    deleteText: {
      color: c.destructive,
    },
    pressed: {
      opacity: 0.85,
    },
    pressedLink: {
      opacity: 0.6,
    },
  });
