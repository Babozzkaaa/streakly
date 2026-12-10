import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import TrackerText from '../../../shared/ui/TrackerText';
import ReorderPressable from '../../../shared/ui/ReorderPressable';
import { useReorderRows } from '../../../shared/hooks/useReorderRows';
import { FlameGlyph, HabitGlyph } from '../../../shared/ui/V8Icons';
import type { TrackerHabit } from '../../../shared/tracker';
import { colors, trackerPaletteTokens } from '../../../shared/theme';
import {
  formatDayLabel,
  formatGoalTimeLeft,
  formatMatrixMonthRange,
  formatMonthLong,
  formatMonthShort,
  formatShortDate,
} from '../../../lib/formatDay';
import { recentDays, habitCheckins, trackerDaysLeft, trackerStreak } from '../../../lib/trackerStats';

type Props = {
  habits: TrackerHabit[];
  today: string;
  days: 7 | 30;
  onOpen: (id: string) => void;
  onToggle: (habit: TrackerHabit, date: string) => void;
  onMove: (id: string, targetId: string, ids: string[]) => void;
  onDragStateChange?: (dragging: boolean) => void;
};

export default function HabitsMatrix({
  habits,
  today,
  days,
  onOpen,
  onToggle,
  onMove,
  onDragStateChange,
}: Props) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { width } = useWindowDimensions();
  const [rowHeights, setRowHeights] = useState<Record<string, number>>({});
  const nameWidth = width <= 400 ? 152 : 174;
  const dates = recentDays(today, days === 7 ? 7 : 23);
  const { register, getRows } = useReorderRows();
  const monthMode = days === 30;

  return (
    <View style={styles.container}>
      <View style={styles.table}>
        <View style={[styles.nameColumn, { width: nameWidth }]}>
          <View style={[styles.headerName, { width: nameWidth }]}>
            <TrackerText face="display" style={styles.periodTitle}>
              {monthMode
                ? formatMatrixMonthRange(dates[0], today)
                : `${formatShortDate(dates[0])} – ${formatShortDate(today)}`}
            </TrackerText>
            <TrackerText style={styles.periodSub}>{monthMode ? '23-day log' : 'This week'}</TrackerText>
          </View>
          {habits.map((habit) => {
            const streak = trackerStreak(habit, today);
            const streakColor =
              streak >= 14 ? '#60A5FA' : streak > 0 ? '#FB923C' : colors.gray;
            return (
              <View
                key={habit.id}
                ref={(node) => register(habit.id, node)}
                collapsable={false}
                onLayout={({ nativeEvent }) => {
                  const next = Math.max(64, Math.ceil(nativeEvent.layout.height));
                  setRowHeights((prev) => (prev[habit.id] === next ? prev : { ...prev, [habit.id]: next }));
                }}
                style={[styles.nameCell, { width: nameWidth }]}
              >
                <ReorderPressable
                  rowId={habit.id}
                  getRows={getRows}
                  onMoveTo={(id, targetId) => onMove(id, targetId, habits.map(({ id }) => id))}
                  onDragStateChange={onDragStateChange}
                  reorderDisabled={habits.length < 2}
                  accessibilityRole="button"
                  accessibilityLabel={`Open details for ${habit.title}`}
                  onPress={() => onOpen(habit.id)}
                  style={styles.nameButton}
                >
                  <View style={styles.iconBox}>
                    <HabitGlyph icon={habit.icon} size={15} color={colors.muted} />
                  </View>
                  <View style={styles.nameCopy}>
                    <TrackerText numberOfLines={2} style={styles.name}>{habit.title}</TrackerText>
                    <TrackerText numberOfLines={1} style={styles.meta}>
                      {habit.kind === 'goal'
                        ? formatGoalTimeLeft(trackerDaysLeft(habit, today), true)
                        : `${habitCheckins(habit, today.slice(0, 7))} days in ${formatMonthShort(today)}`}
                    </TrackerText>
                  </View>
                  <View
                    accessibilityLabel={`${streak} day streak`}
                    style={styles.streakWrap}
                  >
                    <FlameGlyph size={13} color={streakColor} />
                    <TrackerText style={[styles.streak, { color: streakColor }]}>
                      {streak}
                    </TrackerText>
                  </View>
                </ReorderPressable>
              </View>
            );
          })}
        </View>
        <ScrollView
          horizontal
          ref={scroll}
          showsHorizontalScrollIndicator={false}
          style={styles.daysScroll}
          onLayout={() => scroll.current?.scrollToEnd({ animated: false })}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        >
          <View style={styles.daysGrid}>
            <View style={[styles.daysRow, styles.daysHeader]}>
              {dates.map((date, index) => {
                const dateNum = Number(date.slice(-2));
                const weekday = formatDayLabel(date).slice(0, 2);
                const weekend = weekday === 'Sa' || weekday === 'Su';
                const isDivider = monthMode && index > 0 && dateNum === 1;
                return (
                  <View
                    key={date}
                    style={[
                      styles.dayHeader,
                      monthMode && styles.monthDayHeader,
                      date === today && styles.todayHeader,
                      isDivider && styles.monthStart,
                    ]}
                  >
                    {index === 0 || dateNum === 1 ? (
                      <TrackerText numberOfLines={1} style={styles.monthLabel}>
                        {formatMonthLong(date)}
                      </TrackerText>
                    ) : null}
                    <TrackerText style={[styles.weekday, weekend && styles.weekendText, date === today && styles.todayText]}>
                      {weekday}
                    </TrackerText>
                    <View style={[styles.dayNumberWrap, date === today && styles.todayNumberWrap]}>
                      <TrackerText style={[styles.dayNumber, date === today && styles.todayNumber]}>
                        {dateNum}
                      </TrackerText>
                    </View>
                  </View>
                );
              })}
            </View>
            {habits.map((habit, habitIdx) => {
              const isLastHabit = habitIdx === habits.length - 1;
              const palette = trackerPaletteTokens[habit.color];
              const rowHeight = rowHeights[habit.id] ?? 64;
              return (
                <View key={habit.id} style={[styles.daysRow, { minHeight: rowHeight }]}>
                  {dates.map((date, index) => {
                    const value = habit.logs[date];
                    const disabled = date < habit.startDate;
                    const isToday = date === today;
                    const dateNum = Number(date.slice(-2));
                    const isDivider = monthMode && index > 0 && dateNum === 1;
                    return (
                      <Pressable
                        key={date}
                        disabled={disabled}
                        accessibilityRole="button"
                        accessibilityState={{ disabled, selected: value === 'done' }}
                        accessibilityLabel={`${habit.title}, ${formatDayLabel(date)}, ${value ?? 'not checked'}`}
                        onPress={() => onToggle(habit, date)}
                        style={[
                          styles.dayCell,
                          monthMode && styles.monthDayCell,
                          isToday && styles.todayCell,
                          isToday && isLastHabit && styles.todayCellLast,
                          isDivider && styles.monthStart,
                          disabled && styles.disabled,
                        ]}
                      >
                        <View style={styles.markSlot}>
                          {isToday && value === 'done' ? (
                            <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.todayRing, { borderColor: palette.ring }]} />
                          ) : null}
                          <View
                            style={[
                              styles.dayMark,
                              isToday && styles.todayMark,
                              { backgroundColor: palette.empty },
                              isToday && { borderColor: palette.color, backgroundColor: palette.soft },
                              value === 'done' && { backgroundColor: palette.color, borderColor: palette.color },
                              value === 'slip' && styles.slipMark,
                            ]}
                          >
                            {value ? (
                              <Feather
                                name={value === 'done' ? 'check' : 'x'}
                                size={13}
                                color={value === 'done' ? colors.inverse : colors.destructive}
                              />
                            ) : null}
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  table: { flexDirection: 'row' },
  daysScroll: { flex: 1, minWidth: 0 },
  daysGrid: { paddingRight: 6 },
  nameColumn: {
    backgroundColor: colors.card,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  headerName: {
    height: 68,
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    paddingTop: 12,
    paddingRight: 10,
    paddingBottom: 10,
    paddingLeft: 14,
  },
  periodTitle: { color: colors.ink, fontSize: 14, lineHeight: 17.5, fontWeight: '700' },
  periodSub: { color: colors.muted, fontSize: 11, fontWeight: '500' },
  nameCell: {
    minHeight: 64,
    borderTopWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  nameButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 64,
    paddingTop: 10,
    paddingRight: 8,
    paddingBottom: 10,
    paddingLeft: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  nameCopy: { flex: 1, minWidth: 0, gap: 2 },
  name: { color: colors.ink, fontSize: 13, lineHeight: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 11, lineHeight: 14 },
  streakWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  streak: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  daysHeader: {
    height: 68,
    borderTopWidth: 0,
    backgroundColor: colors.card,
  },
  dayHeader: {
    position: 'relative',
    width: 44,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 6,
    paddingHorizontal: 2,
    paddingBottom: 8,
    gap: 3,
  },
  monthDayHeader: { width: 32 },
  monthStart: { borderLeftWidth: 1, borderColor: colors.border },
  monthLabel: {
    position: 'absolute',
    left: 4,
    top: 6,
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    zIndex: 2,
  },
  weekday: { marginTop: 16, color: colors.muted, fontSize: 11, lineHeight: 11, fontWeight: '600' },
  weekendText: { color: colors.weekend },
  dayNumberWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayNumberWrap: {
    backgroundColor: colors.blue,
  },
  dayNumber: { color: colors.ink, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  todayHeader: {
    backgroundColor: colors.blueSoft,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  todayText: { color: colors.sky },
  todayNumber: { color: colors.white },
  dayCell: { width: 44, minHeight: 64, alignItems: 'center', justifyContent: 'center' },
  monthDayCell: { width: 32 },
  todayCell: { backgroundColor: colors.blueSoft },
  todayCellLast: { borderBottomLeftRadius: 10, borderBottomRightRadius: 10 },
  markSlot: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayRing: {
    borderRadius: 16,
    borderWidth: 3,
  },
  dayMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  todayMark: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  slipMark: { backgroundColor: colors.dangerSoft, borderColor: colors.destructive },
  disabled: { opacity: 0.25 },
});
