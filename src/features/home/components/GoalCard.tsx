import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, radius, useColors } from '../../../shared/theme';
import type { Goal } from '../../../shared/types';
import Pill from '../../../shared/ui/Pill';
import { addDays } from '../../../lib/streak';
import { formatShortDate } from '../../../lib/formatDay';

const PREVIEW_COUNT = 12;

interface GoalCardProps {
  goal: Goal;
  checkinDates: string[];
  slipDates: string[];
  daysRemaining: number;
  doneToday: boolean;
  slippedToday: boolean;
  streak: number;
  onCheckIn: () => void;
  onSlip: () => void;
  onPress: () => void;
}

function CirclePreview({
  filled,
  slipped,
  styles,
}: {
  filled: boolean;
  slipped: boolean;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View
      style={[styles.circle, filled && styles.circleFilled, slipped && styles.circleSlipped]}
    />
  );
}

export default function GoalCard({
  goal,
  checkinDates,
  slipDates,
  daysRemaining,
  doneToday,
  slippedToday,
  streak,
  onCheckIn,
  onSlip,
  onPress,
}: GoalCardProps) {
  const c = useColors();
  const styles = React.useMemo(() => makeStyles(c), [c]);
  const filledSet = React.useMemo(() => new Set(checkinDates), [checkinDates]);
  const slipSet = React.useMemo(() => new Set(slipDates), [slipDates]);
  const count = Math.min(goal.duration_days, PREVIEW_COUNT);
  const overflow = goal.duration_days - PREVIEW_COUNT;
  const startedLine = `Started ${formatShortDate(goal.started_at)}`;
  const restartedLine =
    goal.restarted_count > 0 ? ` · Restarted ${goal.restarted_count}×` : '';
  const daysLabel =
    daysRemaining <= 0
      ? 'Finished'
      : daysRemaining === 1
        ? '1 day left'
        : `${daysRemaining} days left`;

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
            color={doneToday ? c.success : c.ink}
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
        {streak > 0 ? (
          <Text style={styles.streak}>{streak}d streak</Text>
        ) : null}
      </View>
      {!doneToday && !slippedToday ? (
        <Pressable
          accessibilityRole="button"
          onPress={onSlip}
          hitSlop={6}
          style={styles.slipLink}
        >
          <Text style={styles.slipText}>I slipped today</Text>
        </Pressable>
      ) : null}
      <View style={styles.circleRow}>
        {Array.from({ length: count }, (_, index) => {
          const day = addDays(goal.started_at, index);
          return (
            <CirclePreview
              key={index}
              filled={filledSet.has(day)}
              slipped={slipSet.has(day)}
              styles={styles}
            />
          );
        })}
        {overflow > 0 ? <Text style={styles.overflow}>+{overflow}</Text> : null}
      </View>
    </Pressable>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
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
      color: c.ink,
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
      borderColor: c.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkInDone: {
      borderColor: c.success,
    },
    checkInLabel: {
      color: c.ink,
      fontSize: 13,
      fontWeight: '700',
    },
    checkInLabelDone: {
      color: c.success,
    },
    meta: {
      flex: 1,
      color: c.gray,
      fontSize: 12,
      fontWeight: '400',
    },
    streak: {
      color: c.ink,
      fontSize: 12,
      fontWeight: '700',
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
      borderColor: c.placeholder,
    },
    circleFilled: {
      backgroundColor: c.ink,
      borderColor: c.ink,
    },
    circleSlipped: {
      backgroundColor: c.slip,
      borderColor: c.slip,
    },
    overflow: {
      color: c.gray,
      fontSize: 12,
      fontWeight: '600',
      marginLeft: 4,
    },
    slipLink: {
      marginTop: 8,
      alignSelf: 'flex-start',
    },
    slipText: {
      color: c.gray,
      fontSize: 12,
      fontWeight: '600',
    },
  });
