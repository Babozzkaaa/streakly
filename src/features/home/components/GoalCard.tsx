import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../shared/theme';
import type { Goal } from '../../../shared/types';
import Pill from '../../../shared/ui/Pill';
import { addDays } from '../../../lib/streak';
import { formatShortDate } from '../../../lib/formatDay';

const PREVIEW_COUNT = 12;

interface GoalCardProps {
  goal: Goal;
  checkinDates: string[];
  daysLeft: number;
  doneToday: boolean;
  onCheckIn: () => void;
  onPress: () => void;
}

function CirclePreview({ filled }: { filled: boolean }) {
  return <View style={[styles.circle, filled && styles.circleFilled]} />;
}

export default function GoalCard({
  goal,
  checkinDates,
  daysLeft,
  doneToday,
  onCheckIn,
  onPress,
}: GoalCardProps) {
  const filledSet = React.useMemo(() => new Set(checkinDates), [checkinDates]);
  const count = Math.min(goal.duration_days, PREVIEW_COUNT);
  const overflow = goal.duration_days - PREVIEW_COUNT;
  const startedLine = `Started ${formatShortDate(goal.started_at)}`;
  const restartedLine =
    goal.restarted_count > 0 ? ` · Restarted ${goal.restarted_count}×` : '';
  const daysLabel =
    daysLeft <= 0
      ? 'Last day'
      : daysLeft === 1
        ? '1 day left'
        : `${daysLeft} days left`;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.headerRow}>
        <Text style={styles.title} numberOfLines={2}>
          {goal.title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={doneToday ? 'Checked in today' : 'Check in'}
          accessibilityState={{ disabled: doneToday }}
          onPress={doneToday ? undefined : onCheckIn}
          disabled={doneToday}
          hitSlop={4}
          style={[styles.checkIn, doneToday && styles.checkInDone]}
        >
          <Ionicons
            name={doneToday ? 'checkmark-circle' : 'add-circle-outline'}
            size={16}
            color={doneToday ? colors.success : colors.ink}
          />
          <Text
            style={[styles.checkInLabel, doneToday && styles.checkInLabelDone]}
          >
            {doneToday ? 'Done' : 'Check In'}
          </Text>
        </Pressable>
      </View>
      <View style={styles.metaRow}>
        <Pill label={daysLabel} />
        <Text style={styles.meta} numberOfLines={1}>
          {startedLine}
          {restartedLine}
        </Text>
      </View>
      <View style={styles.circleRow}>
        {Array.from({ length: count }, (_, index) => (
          <CirclePreview
            key={index}
            filled={filledSet.has(addDays(goal.started_at, index))}
          />
        ))}
        {overflow > 0 ? <Text style={styles.overflow}>+{overflow}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.card,
    padding: 16,
    marginBottom: 12,
  },
  pressed: {
    opacity: 0.85,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  title: {
    flex: 1,
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  checkIn: {
    minHeight: 34,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkInDone: {
    borderColor: colors.success,
  },
  checkInLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  checkInLabelDone: {
    color: colors.success,
  },
  meta: {
    flex: 1,
    color: colors.gray,
    fontSize: 12,
    fontWeight: '400',
  },
  circleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 8,
  },
  circle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.placeholder,
  },
  circleFilled: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  overflow: {
    color: colors.gray,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
});
