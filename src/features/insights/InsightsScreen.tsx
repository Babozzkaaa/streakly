import React, { useMemo, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { formatDayLabel, formatGoalTimeLeft } from '../../lib/formatDay';
import { getTrackerInsights } from '../../lib/trackerInsights';
import { colors, trackerPaletteTokens } from '../../shared/theme';
import { useReorderRows } from '../../shared/hooks/useReorderRows';
import ReorderPressable from '../../shared/ui/ReorderPressable';
import { HabitGlyph } from '../../shared/ui/V8Icons';
import type { TrackerHabit } from '../../shared/tracker';
import Button from '../../shared/ui/Button';
import { trackerPageStyles as ui } from '../../shared/ui/TrackerPage';
import TrackerText from '../../shared/ui/TrackerText';

type Range = 7 | 30;

function shortLabel(text: string, maxLen = 12) {
  const clean = text.trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

export default function InsightsScreen({
  habits,
  today,
  range,
  setRange,
  onOpen,
  onGoHabits,
  onMoveTo,
  onDragStateChange,
}: {
  habits: TrackerHabit[];
  today: string;
  range: Range;
  setRange: (days: Range) => void;
  onOpen: (id: string) => void;
  onGoHabits: () => void;
  onMoveTo?: (id: string, targetId: string, visibleIds: string[]) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const { width } = useWindowDimensions();
  const kpiFontSize = Math.min(24, Math.max(20, Math.round(width * 0.05)));
  const [selectedDate, setSelectedDate] = useState(today);
  const data = useMemo(() => getTrackerInsights(habits, today, range), [habits, today, range]);
  const selectedIndex = data.days.findIndex(({ date }) => date === selectedDate);
  const selected = data.days[selectedIndex] ?? data.days.at(-1)!;
  const healthIds = data.rows.map(({ habit }) => habit.id);
  const goalIds = data.goals.map(({ habit }) => habit.id);
  const healthRows = useReorderRows();
  const goalRows = useReorderRows();
  const momentumText =
    data.momentum > 0
      ? `+${data.momentum}% momentum`
      : data.momentum < 0
        ? `${data.momentum}% vs prior`
        : 'Steady pace';

  return (
    <>
      <View style={styles.headerRow}>
        <View style={styles.grow}>
          <TrackerText face="display" accessibilityRole="header" style={ui.section}>
            Streak Insights
          </TrackerText>
          <TrackerText style={styles.subtitle}>Last {range} days · Active habits</TrackerText>
        </View>
        <View style={styles.segmented} accessibilityRole="tablist" aria-label="Insights time range">
          {([7, 30] as const).map((days) => {
            const active = range === days;
            return (
              <Pressable
                key={days}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setRange(days)}
                style={[styles.segBtn, active && styles.segBtnActive]}
              >
                <TrackerText style={[styles.segText, active && styles.segTextActive]}>
                  {days} Days
                </TrackerText>
              </Pressable>
            );
          })}
        </View>
      </View>
      {habits.length === 0 ? (
        <View style={styles.emptyCard}>
          <TrackerText style={styles.emptyTitle}>No habits to analyze yet</TrackerText>
          <TrackerText style={styles.emptyCopy}>
            Add a habit or goal in the Habits tab to unlock streak consistency and momentum insights.
          </TrackerText>
          <Button title="Go to Habits" onPress={onGoHabits} />
        </View>
      ) : (
        <>
          <View style={styles.stats}>
            <Stat
              title="Consistency"
              value={`${data.consistency}%`}
              detail={`${range}-day avg`}
              valueSize={kpiFontSize}
            />
            <Stat
              title="Check-ins"
              value={String(data.total)}
              detail={`${habits.length} active`}
              valueSize={kpiFontSize}
            />
            <Stat
              title="Best Streak"
              value={`${data.best?.streak ?? 0}d`}
              detail={shortLabel(data.best?.habit.title ?? '', 12)}
              valueSize={kpiFontSize}
            />
          </View>
          <View style={styles.chartCard}>
            <View style={styles.chartHead}>
              <TrackerText face="display" style={styles.chartTitle}>Daily Completion</TrackerText>
              <View
                style={[
                  styles.momentum,
                  data.momentum > 0
                    ? styles.momentumUp
                    : data.momentum < 0
                      ? styles.momentumDown
                      : styles.momentumFlat,
                ]}
              >
                <TrackerText
                  style={[
                    styles.momentumText,
                    {
                      color:
                        data.momentum > 0
                          ? colors.emerald
                          : data.momentum < 0
                            ? colors.coral
                            : colors.muted,
                    },
                  ]}
                >
                  {momentumText}
                </TrackerText>
              </View>
            </View>
            <View style={styles.chart}>
              {data.days.map((day, index) => {
                const active = day.date === selected.date;
                const lastIndex = data.days.length - 1;
                const label = range === 7 || index === lastIndex || (index % 7 === 0 && index < lastIndex - 1);
                const bar = active
                  ? '#60A5FA'
                  : day.rate >= 75
                    ? '#34D399'
                    : day.count > 0
                      ? 'rgba(96, 165, 250, 0.45)'
                      : 'rgba(255, 255, 255, 0.08)';
                const barHeight = day.count > 0 ? Math.max(8, Math.round((day.rate / 100) * 104)) : 4;
                return (
                  <Pressable
                    key={day.date}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${formatDayLabel(day.date)}: ${day.count} of ${habits.length} habits`}
                    style={styles.barControl}
                    onPress={() => setSelectedDate(day.date)}
                  >
                    <View style={styles.todayDotSlot}>
                      {day.date === today ? <View style={styles.todayMark} /> : null}
                    </View>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height: barHeight,
                            width: range === 7 ? 26 : '62%',
                            maxWidth: '72%',
                            borderRadius: range === 7 ? 6 : 2.5,
                            backgroundColor: bar,
                          },
                        ]}
                      />
                    </View>
                    <View pointerEvents="none" style={[styles.tickSlot, range === 30 && styles.denseTickSlot]}>
                      {label ? (
                        <TrackerText
                          numberOfLines={range === 30 ? 1 : undefined}
                          style={[styles.tick, active && styles.tickActive]}
                        >
                          {chartLabel(day.date, range)}
                        </TrackerText>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.inspect} accessibilityLiveRegion="polite">
              <TrackerText style={styles.inspectLabel}>
                {formatDayLabel(selected.date)}{selected.date === today ? ' (Today)' : ''}
              </TrackerText>
              <TrackerText style={styles.inspectValue}>
                {selected.count}/{habits.length} habits ({selected.rate}%)
              </TrackerText>
            </View>
          </View>
          <View style={styles.sectionGroup}>
            <View style={styles.sectionHead}>
              <TrackerText face="display" accessibilityRole="header" style={ui.section}>
                Habit Health
              </TrackerText>
              <TrackerText style={styles.subtitle}>Tap to inspect</TrackerText>
            </View>
            <View style={styles.healthList}>
              {data.rows.map(({ habit, count, rate, streak, tone }) => (
                <HealthCard
                  key={habit.id}
                  habit={habit}
                  detail={`${count}/${range}d · ${streak}d streak`}
                  badge={tone}
                  rate={rate}
                  onOpen={() => onOpen(habit.id)}
                  reorder={
                    onMoveTo
                      ? { ...healthRows, ids: healthIds, onMoveTo, onDragStateChange }
                      : undefined
                  }
                />
              ))}
            </View>
          </View>
          {data.goals.length || data.milestone ? (
            <View style={styles.sectionGroup}>
              <TrackerText face="display" accessibilityRole="header" style={ui.section}>
                Goals & Milestones
              </TrackerText>
              <View style={styles.healthList}>
                {data.goals.map(({ habit, count, rate, daysLeft }) => (
                  <MilestoneGoalCard
                    key={habit.id}
                    habit={habit}
                    detail={`${count} / ${habit.targetDays} days logged · `}
                    timeLeft={formatGoalTimeLeft(daysLeft, true)}
                    late={daysLeft <= 0}
                    badge={`${rate}%`}
                    rate={rate}
                    onOpen={() => onOpen(habit.id)}
                    reorder={
                      onMoveTo
                        ? { ...goalRows, ids: goalIds, onMoveTo, onDragStateChange }
                        : undefined
                    }
                  />
                ))}
                {data.milestone ? (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.milestoneCard}
                    onPress={() => onOpen(data.milestone!.habit.id)}
                  >
                    <View style={styles.healthTop}>
                      <View style={styles.grow}>
                        <TrackerText style={styles.habitRowTitle}>
                          Next Milestone: {data.milestone.target}-Day Streak
                        </TrackerText>
                        <TrackerText style={styles.habitRowMeta}>
                          {data.milestone.habit.title} · {data.milestone.away}{' '}
                          {data.milestone.away === 1 ? 'day' : 'days'} away
                        </TrackerText>
                      </View>
                      <View style={[styles.badge, styles.badgeNeutral]}>
                        <TrackerText style={[styles.badgeText, { color: colors.muted }]}>
                          {data.milestone.streak}d
                        </TrackerText>
                      </View>
                      <Feather name="chevron-right" size={17} color={colors.muted} />
                    </View>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}
        </>
      )}
    </>
  );
}

function chartLabel(date: string, range: Range) {
  const day = new Date(`${date}T12:00:00`);
  const weekday = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][day.getDay()];
  return range === 7 ? `${weekday} ${Number(date.slice(-2))}` : String(Number(date.slice(-2)));
}

function HealthCard({
  habit,
  detail,
  badge,
  rate,
  onOpen,
  reorder,
}: {
  habit: TrackerHabit;
  detail: string;
  badge: string;
  rate: number;
  onOpen: () => void;
  reorder?: {
    ids: string[];
    register: (id: string, node: React.ElementRef<typeof View> | null) => void;
    getRows: () => Promise<import('../../shared/ui/ReorderPressable').ReorderRowBounds[]>;
    onMoveTo: (id: string, targetId: string, visibleIds: string[]) => void;
    onDragStateChange?: (dragging: boolean) => void;
  };
}) {
  const palette = trackerPaletteTokens[habit.color];
  const strong = badge === 'Strong';
  const slipped = badge === 'Slipped today';
  return (
    <View ref={reorder ? (node) => reorder.register(habit.id, node) : undefined} collapsable={false}>
      <ReorderPressable
        rowId={habit.id}
        getRows={reorder?.getRows}
        onMoveTo={(id, targetId) => reorder?.onMoveTo(id, targetId, reorder.ids)}
        onDragStateChange={reorder?.onDragStateChange}
        reorderDisabled={!reorder || reorder.ids.length < 2}
        accessibilityRole="button"
        accessibilityLabel={`Open details for ${habit.title}`}
        style={styles.healthRow}
        onPress={onOpen}
      >
        <View style={styles.healthTop}>
          <View style={styles.healthInfo}>
            <View
              style={[
                styles.healthIcon,
                { backgroundColor: palette.soft, borderWidth: 1, borderColor: palette.border },
              ]}
            >
              <HabitGlyph icon={habit.icon} size={17} color={palette.color} />
            </View>
            <View style={styles.grow}>
              <TrackerText numberOfLines={1} style={styles.habitRowTitle}>{habit.title}</TrackerText>
              <TrackerText style={styles.habitRowMeta}>{detail}</TrackerText>
            </View>
          </View>
          <View
            style={[
              styles.badge,
              slipped ? styles.badgeSlip : strong ? styles.badgeStrong : styles.badgeNeutral,
            ]}
          >
            <TrackerText
              style={[
                styles.badgeText,
                { color: slipped ? colors.dangerText : strong ? colors.emerald : colors.muted },
              ]}
            >
              {badge}
            </TrackerText>
          </View>
        </View>
        <View style={styles.healthTrack}>
          <View style={{ height: '100%', width: `${rate}%`, backgroundColor: palette.color, borderRadius: 999 }} />
        </View>
      </ReorderPressable>
    </View>
  );
}

function MilestoneGoalCard({
  habit,
  detail,
  timeLeft,
  late,
  badge,
  rate,
  onOpen,
  reorder,
}: {
  habit: TrackerHabit;
  detail: string;
  timeLeft: string;
  late: boolean;
  badge: string;
  rate: number;
  onOpen: () => void;
  reorder?: {
    ids: string[];
    register: (id: string, node: React.ElementRef<typeof View> | null) => void;
    getRows: () => Promise<import('../../shared/ui/ReorderPressable').ReorderRowBounds[]>;
    onMoveTo: (id: string, targetId: string, visibleIds: string[]) => void;
    onDragStateChange?: (dragging: boolean) => void;
  };
}) {
  const palette = trackerPaletteTokens[habit.color];
  return (
    <View ref={reorder ? (node) => reorder.register(habit.id, node) : undefined} collapsable={false}>
      <ReorderPressable
        rowId={habit.id}
        getRows={reorder?.getRows}
        onMoveTo={(id, targetId) => reorder?.onMoveTo(id, targetId, reorder.ids)}
        onDragStateChange={reorder?.onDragStateChange}
        reorderDisabled={!reorder || reorder.ids.length < 2}
        accessibilityRole="button"
        accessibilityLabel={`Open details for ${habit.title}`}
        style={styles.milestoneCard}
        onPress={onOpen}
      >
        <View style={styles.healthTop}>
          <View style={styles.grow}>
            <TrackerText style={styles.habitRowTitle}>{habit.title}</TrackerText>
            <TrackerText style={styles.habitRowMeta}>
              {detail}
              <TrackerText style={late ? { color: colors.dangerText } : undefined}>{timeLeft}</TrackerText>
            </TrackerText>
          </View>
          <View style={[styles.badge, styles.badgeStrong]}>
            <TrackerText style={[styles.badgeText, { color: colors.emerald }]}>{badge}</TrackerText>
          </View>
          <Feather name="chevron-right" size={17} color={colors.muted} />
        </View>
        <View style={styles.goalTrack}>
          <View style={{ height: '100%', width: `${rate}%`, backgroundColor: palette.color, borderRadius: 999 }} />
        </View>
      </ReorderPressable>
    </View>
  );
}

function Stat({
  title,
  value,
  detail,
  valueSize,
}: {
  title: string;
  value: string;
  detail: string;
  valueSize: number;
}) {
  return (
    <View style={styles.stat}>
      <TrackerText face="display" style={[styles.value, { fontSize: valueSize, lineHeight: Math.round(valueSize * 1.1) }]}>
        {value}
      </TrackerText>
      <TrackerText style={styles.statLbl}>{title}</TrackerText>
      <TrackerText numberOfLines={1} style={styles.statSub}>
        {detail}
      </TrackerText>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0, gap: 2 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  subtitle: { color: colors.muted, fontSize: 13 },
  segmented: { flexDirection: 'row', alignItems: 'center' },
  segBtn: {
    minHeight: 36,
    minWidth: 78,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: {
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  segText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  segTextActive: { color: colors.ink },
  emptyCard: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.outline,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  emptyCopy: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', maxWidth: 260 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 3,
  },
  value: { color: colors.ink, fontWeight: '800', fontVariant: ['tabular-nums'] },
  statLbl: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  statSub: { color: colors.gray, fontSize: 11 },
  chartCard: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  chartHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  chartTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  momentum: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1 },
  momentumUp: { backgroundColor: 'rgba(52, 211, 153, 0.14)', borderColor: 'rgba(52, 211, 153, 0.34)' },
  momentumDown: { backgroundColor: 'rgba(251, 146, 60, 0.14)', borderColor: 'rgba(251, 146, 60, 0.34)' },
  momentumFlat: { backgroundColor: colors.surface, borderColor: colors.border },
  momentumText: { fontSize: 11, fontWeight: '700' },
  chart: { flexDirection: 'row', height: 148, minWidth: 0 },
  barControl: { flex: 1, minWidth: 0, alignItems: 'center' },
  todayDotSlot: { height: 14, justifyContent: 'center', alignItems: 'center' },
  todayMark: { height: 5, width: 5, borderRadius: 2.5, backgroundColor: '#60A5FA' },
  track: {
    width: '100%',
    height: 104,
    justifyContent: 'flex-end',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  bar: { borderRadius: 6 },
  tickSlot: { height: 28, justifyContent: 'center', alignItems: 'center' },
  denseTickSlot: { width: 36 },
  tick: { color: '#8B949E', fontSize: 10, fontWeight: '600' },
  tickActive: { color: '#F3F6FA' },
  inspect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: colors.inset,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  inspectLabel: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  inspectValue: { color: colors.sky, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  sectionGroup: { gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  healthList: { gap: 8 },
  healthRow: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  healthTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  healthInfo: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  healthIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  habitRowTitle: { color: colors.ink, fontSize: 15, lineHeight: 19.5, fontWeight: '600' },
  habitRowMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  badgeStrong: { backgroundColor: 'rgba(52, 211, 153, 0.14)' },
  badgeSlip: { backgroundColor: colors.dangerSoft },
  badgeNeutral: { backgroundColor: colors.surface },
  badgeText: { fontSize: 11, fontWeight: '700' },
  healthTrack: { height: 6, backgroundColor: colors.inset, borderRadius: 999, overflow: 'hidden' },
  milestoneCard: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  goalTrack: { height: 8, backgroundColor: colors.inset, borderRadius: 999, overflow: 'hidden' },
});
