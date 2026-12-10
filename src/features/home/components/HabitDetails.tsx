import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import { formatGoalTimeLeft, formatMonthShort, formatShortDate } from '../../../lib/formatDay';
import { habitCheckins, todayGoalCountdown, trackerStreak } from '../../../lib/trackerStats';
import { colors, trackerPaletteTokens } from '../../../shared/theme';
import type { LogValue, TrackerHabit } from '../../../shared/tracker';
import TrackerText from '../../../shared/ui/TrackerText';
import { HabitGlyph } from '../../../shared/ui/V8Icons';
import { styles } from '../homeStyles';
import { ActionButton, HabitChain, MiniButton } from './HomeParts';

export default function HabitDetails({
  habit,
  today,
  onLog,
  onClose,
  onEdit,
  onArchive,
  onRestart,
  error,
}: {
  habit: TrackerHabit;
  today: string;
  onLog: (value: LogValue) => Promise<void>;
  onClose: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onRestart?: () => void;
  error?: string;
}) {
  const logged = habit.logs[today];
  const checkedIn = logged === 'done';
  const [saving, setSaving] = useState<{ value: LogValue; undo: boolean } | null>(null);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [checkScale] = useState(() => new Animated.Value(1));
  const previousCheckIn = useRef(checkedIn);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setReduceMotion(enabled);
    }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (previousCheckIn.current === checkedIn) return;
    previousCheckIn.current = checkedIn;
    if (reduceMotion) return;
    checkScale.setValue(0.97);
    const animation = Animated.timing(checkScale, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => {
      animation.stop();
      checkScale.setValue(1);
    };
  }, [checkScale, checkedIn, reduceMotion]);

  async function saveLog(value: LogValue) {
    if (saving) return;
    setSaving({ value, undo: logged === value });
    try {
      await onLog(value);
    } finally {
      setSaving(null);
    }
  }

  const savingCheckIn = saving?.value === 'done';
  const checkInLabel = savingCheckIn
    ? (saving.undo ? 'Undoing check-in…' : 'Saving check-in…')
    : (checkedIn ? 'Undo check-in' : 'Check in');
  const palette = trackerPaletteTokens[habit.color];
  const countdown = habit.kind === 'goal' ? todayGoalCountdown(habit, today) : null;
  const stats = [
    ['Streak', `${trackerStreak(habit, today)}d`],
    [`In ${formatMonthShort(today)}`, habitCheckins(habit, today.slice(0, 7))],
    ['Total Days', habitCheckins(habit)],
  ];
  return (
    <View style={local.content}>
      <View style={local.header}>
        <View style={local.titleWrap}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: palette.soft, borderWidth: 1, borderColor: palette.border },
            ]}
          >
            <HabitGlyph icon={habit.icon} size={17} color={palette.color} />
          </View>
          <View style={local.titleCopy}>
            <TrackerText face="display" accessibilityRole="header" style={local.title}>
              {habit.title}
            </TrackerText>
            {countdown ? (
              <TrackerText style={styles.muted}>
                Timed Goal ·{' '}
                <TrackerText style={{ color: countdown.accent ? colors[countdown.accent] : colors.muted }}>
                  {formatGoalTimeLeft(countdown.days)}
                </TrackerText>
                {' '}(Started {formatShortDate(habit.startDate)})
              </TrackerText>
            ) : (
              <TrackerText style={styles.muted}>Daily Habit · Started {formatShortDate(habit.startDate)}</TrackerText>
            )}
          </View>
        </View>
        <MiniButton label="Close" icon="x" onPress={onClose} />
      </View>
      <View style={local.statsRow}>
        {stats.map(([label, value]) => (
          <View key={label} style={local.stat}>
            <TrackerText face="display" style={local.statVal}>{value}</TrackerText>
            <TrackerText style={local.statLbl}>{label}</TrackerText>
          </View>
        ))}
      </View>
      <View style={local.timelineWrap}>
        <TrackerText face="display" style={styles.sectionTitle}>Recent Timeline</TrackerText>
        <HabitChain habit={habit} today={today} count={14} />
      </View>
      <View style={local.actions}>
        {error ? <TrackerText accessibilityRole="alert" style={styles.error}>{error}</TrackerText> : null}
        <Animated.View style={{ transform: [{ scale: checkScale }] }}>
          <ActionButton
            label={checkInLabel}
            onPress={() => void saveLog('done')}
            busy={savingCheckIn}
            disabled={saving !== null}
          />
        </Animated.View>
        <ActionButton
          label={saving?.value === 'slip' ? 'Saving…' : logged === 'slip' ? 'Remove missed entry' : 'Mark as missed'}
          onPress={() => void saveLog('slip')}
          busy={saving?.value === 'slip'}
          disabled={saving !== null}
          secondary
        />
        <View style={styles.choiceRow}>
          <View style={local.footerButton}>
            <ActionButton label="Edit" onPress={onEdit} disabled={saving !== null} secondary />
          </View>
          {onRestart ? (
            <View style={local.footerButton}>
              <ActionButton label="Restart" onPress={onRestart} disabled={saving !== null} secondary />
            </View>
          ) : null}
          <View style={local.footerButton}>
            <ActionButton label="Archive" onPress={onArchive} disabled={saving !== null} secondary />
          </View>
        </View>
      </View>
    </View>
  );
}

const local = {
  content: { gap: 14 },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 10,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  titleCopy: { flex: 1, minWidth: 0, gap: 2 },
  title: { color: colors.ink, fontSize: 18, fontWeight: '700' as const, lineHeight: 22.5 },
  statsRow: { flexDirection: 'row' as const, gap: 8 },
  stat: {
    flex: 1,
    alignItems: 'center' as const,
    gap: 2,
    padding: 10,
    borderRadius: 14,
    backgroundColor: colors.inset,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statVal: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '800' as const,
    fontVariant: ['tabular-nums' as const],
  },
  statLbl: { color: colors.muted, fontSize: 11 },
  timelineWrap: { gap: 6 },
  actions: { gap: 8 },
  footerButton: { flex: 1 },
};
