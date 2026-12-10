import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, View, useWindowDimensions, type TextLayoutEvent } from 'react-native';
import { Feather } from '@expo/vector-icons';
import TrackerText from '../../../shared/ui/TrackerText';
import { colors } from '../../../shared/theme';
import ReorderPressable, { type ReorderRowBounds } from '../../../shared/ui/ReorderPressable';
import { FlameGlyph, HabitGlyph } from '../../../shared/ui/V8Icons';
import type { DueBucket, TrackerApi, TrackerHabit } from '../../../shared/tracker';
import { dueLabel } from '../../../lib/trackerDates';
import { formatGoalTimeLeft, formatMonthShort } from '../../../lib/formatDay';
import { habitCheckins, todayGoalCountdown, todayStreakStatus } from '../../../lib/trackerStats';
import { styles } from '../homeStyles';

export function Card({ children, style }: React.PropsWithChildren<{ style?: object }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Section({
  title,
  action,
  actionIcon,
  onAction,
}: {
  title: string;
  action?: string;
  actionIcon?: React.ComponentProps<typeof Feather>['name'];
  onAction?: () => void;
}) {
  return (
    <View style={styles.section}>
      <TrackerText face="display" style={styles.sectionTitle}>{title}</TrackerText>
      {action && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={styles.sectionAction}>
          {actionIcon ? <Feather name={actionIcon} size={15} color={colors.sky} /> : null}
          <TrackerText style={styles.actionText}>{action}</TrackerText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Empty({
  title,
  body,
}: {
  title: string;
  body: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <TrackerText style={styles.emptyTitle}>{title}</TrackerText>
      <TrackerText style={styles.emptyCopy}>{body}</TrackerText>
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  secondary,
  destructive,
  style,
  busy = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  destructive?: boolean;
  style?: object;
  busy?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      aria-busy={busy || undefined}
      aria-disabled={disabled || busy || undefined}
      disabled={disabled || busy}
      onPress={onPress}
      style={[
        styles.actionButton,
        secondary && styles.actionSecondary,
        destructive && styles.actionDestructive,
        style,
      ]}
    >
      {busy ? <ActivityIndicator size="small" color={secondary ? colors.ink : colors.white} /> : null}
      <TrackerText
        style={[
          styles.actionButtonText,
          secondary && styles.actionButtonSecondaryText,
        ]}
      >
        {label}
      </TrackerText>
    </Pressable>
  );
}

export function FieldLabel({ children }: React.PropsWithChildren) {
  return <TrackerText style={styles.fieldLabel}>{children}</TrackerText>;
}

export function TaskDuePicker({
  options,
  value,
  onChange,
}: {
  options: DueBucket[];
  value: string;
  onChange: (due: DueBucket) => void;
}) {
  const [open, setOpen] = useState(false);
  if (Platform.OS === 'web') {
    return (
      <select
        aria-label="Due"
        value={value}
        onChange={({ target }) => {
          const due = options.find((option) => option === target.value);
          if (due) onChange(due);
        }}
        style={{
          width: '100%',
          minHeight: 44,
          padding: '10px 12px',
          border: `1px solid ${colors.outline}`,
          borderRadius: 14,
          background: colors.inset,
          color: colors.ink,
          colorScheme: 'dark',
          fontFamily: 'Jakarta400, sans-serif',
          fontSize: 14,
        }}
      >
        {!options.some((option) => option === value) ? <option value={value}>{value}</option> : null}
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    );
  }
  return (
    <View style={styles.duePicker}>
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel="Due"
        accessibilityValue={{ text: value }}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={[styles.input, styles.rowBetween]}
      >
        <TrackerText style={styles.bodyText}>{value}</TrackerText>
        <Feather name="chevron-down" size={16} color={colors.muted} />
      </Pressable>
      {open ? options.map((option) => (
        <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityState={{ selected: option === value }}
          onPress={() => {
            onChange(option);
            setOpen(false);
          }}
          style={[styles.input, styles.row]}
        >
          <TrackerText style={styles.bodyText}>{option}</TrackerText>
        </Pressable>
      )) : null}
    </View>
  );
}

export function MiniButton({
  label,
  icon,
  onPress,
  disabled,
  subtle,
}: {
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  onPress: () => void;
  disabled?: boolean;
  subtle?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.miniButton, subtle && styles.rowAction, disabled && styles.disabled]}
    >
      {subtle ? (
        <Feather name={icon} size={16} color={colors.gray} />
      ) : (
        <View style={styles.miniButtonTile}>
          <Feather name={icon} size={18} color={colors.muted} />
        </View>
      )}
    </Pressable>
  );
}

export function ProgressLane({ label, done, total }: { label: string; done: number; total: number }) {
  return (
    <View style={styles.progressLane}>
      <TrackerText style={styles.laneLabel}>{label}</TrackerText>
      {total > 12 ? (
        <View style={styles.laneTrack}>
          <View style={[styles.laneFill, { width: `${(done / total) * 100}%` }]} />
        </View>
      ) : (
        <View style={styles.progressTicks}>
          {Array.from({ length: total }, (_, index) => (
            <View
              key={index}
              style={[
                styles.progressTick,
                index === 0 && styles.progressTickFirst,
                index === total - 1 && styles.progressTickLast,
                index < done && styles.progressTickDone,
              ]}
            />
          ))}
        </View>
      )}
      <TrackerText style={styles.laneCount}>{total ? `${done} / ${total}` : 'None'}</TrackerText>
    </View>
  );
}

export function HabitRow({
  item,
  today,
  divided,
  onOpen,
  onToggle,
  register,
  getRows,
  onMoveTo,
  onDragStateChange,
}: {
  item: TrackerHabit;
  today: string;
  divided?: boolean;
  onOpen: () => void;
  onToggle: () => void;
  register: (id: string, node: React.ElementRef<typeof View> | null) => void;
  getRows: () => Promise<ReorderRowBounds[]>;
  onMoveTo: (id: string, targetId: string) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const { width } = useWindowDimensions();
  const narrow = width <= 360;
  const status = item.logs[today];
  const isDone = status === 'done';
  return (
    <View
      ref={(node) => register(item.id, node)}
      collapsable={false}
      style={[styles.habitRow, divided && styles.habitRowDivided, narrow && { gap: 8 }]}
    >
      <ReorderPressable
        rowId={item.id}
        getRows={getRows}
        onMoveTo={onMoveTo}
        onDragStateChange={onDragStateChange}
        accessibilityRole="button"
        accessibilityLabel={`Open details for ${item.title}`}
        onPress={onOpen}
        style={[styles.habitTrigger, narrow && { gap: 8 }]}
      >
        <View style={[styles.iconBox, narrow && { width: 28 }]}>
          <HabitGlyph icon={item.icon} size={17} color={colors.muted} />
        </View>
        <View style={styles.flex}>
          <TrackerText numberOfLines={1} style={styles.habitRowTitle}>
            {item.title}
          </TrackerText>
          {status === 'slip' ? <TrackerText style={styles.small}>Slip logged</TrackerText> : null}
          <View style={styles.habitMetaRow}>
            <TrackerText style={styles.habitRowMeta}>
              {habitCheckins(item, today.slice(0, 7))} days in {formatMonthShort(today)} ·
            </TrackerText>
            <TodayStreak item={item} today={today} />
          </View>
        </View>
      </ReorderPressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${isDone ? 'Undo check-in for' : 'Check in'} ${item.title}`}
        accessibilityState={{ checked: isDone }}
        onPress={onToggle}
        style={[
          styles.checkButton,
          styles.checkButtonCompact,
          narrow && styles.checkButtonNarrow,
          isDone && styles.checkedCompact,
        ]}
      >
        <View style={[styles.checkMark, isDone && { borderColor: colors.mint }]}>
          {isDone ? <Feather name="check" size={12} color={colors.mint} /> : null}
        </View>
        <TrackerText style={[styles.checkText, isDone && styles.checkedText]}>
          {isDone ? 'Done' : 'Check in'}
        </TrackerText>
      </Pressable>
    </View>
  );
}

export function GoalRow({
  item,
  today,
  onOpen,
  onDone,
  onSlip,
  register,
  getRows,
  onMoveTo,
  onDragStateChange,
}: {
  item: TrackerHabit;
  today: string;
  onOpen: () => void;
  onDone: () => void;
  onSlip: () => void;
  register: (id: string, node: React.ElementRef<typeof View> | null) => void;
  getRows: () => Promise<ReorderRowBounds[]>;
  onMoveTo: (id: string, targetId: string) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const { width } = useWindowDimensions();
  const narrow = width <= 360;
  const status = item.logs[today];
  const isDone = status === 'done';
  const isSlip = status === 'slip';
  const countdown = todayGoalCountdown(item, today);
  return (
    <View ref={(node) => register(item.id, node)} collapsable={false}>
      <View style={[styles.goalCard, isDone && styles.goalCardChecked]}>
        <View style={styles.goalHead}>
          <ReorderPressable
            rowId={item.id}
            getRows={getRows}
            onMoveTo={onMoveTo}
            onDragStateChange={onDragStateChange}
            accessibilityRole="button"
            accessibilityLabel={`Open details for ${item.title}`}
            onPress={onOpen}
            style={styles.goalTitleBtn}
          >
            <View style={[styles.iconBox, styles.goalIconBox]}>
              <HabitGlyph icon={item.icon} size={17} color={colors.muted} />
            </View>
            <TrackerText face="display" numberOfLines={1} style={styles.goalTitleText}>
              {item.title}
            </TrackerText>
          </ReorderPressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${isDone ? 'Undo check-in for' : 'Check in'} ${item.title}`}
            accessibilityState={{ selected: isDone }}
            onPress={onDone}
            style={[
              styles.checkButton,
              narrow && styles.checkButtonNarrow,
              isSlip && styles.slipped,
            ]}
          >
            <View
              style={[
                styles.checkMark,
                isDone && { borderColor: colors.mint },
                isSlip && { borderColor: colors.dangerText },
              ]}
            >
              {isDone ? <Feather name="check" size={12} color={colors.mint} /> : null}
            </View>
            <TrackerText
              style={[
                styles.checkText,
                isDone && styles.checkedText,
                isSlip && styles.slippedText,
              ]}
            >
              {isDone ? 'Done' : 'Check in'}
            </TrackerText>
          </Pressable>
        </View>
        <View style={styles.goalMetaRow}>
          <TrackerText
            style={[
              styles.goalBadge,
              countdown.accent === 'amber' && styles.goalBadgeSoon,
              countdown.accent === 'dangerText' && styles.goalBadgeUrgent,
            ]}
          >
            {formatGoalTimeLeft(countdown.days)}
          </TrackerText>
          <TodayStreak item={item} today={today} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isSlip ? 'Undo slip' : 'Log a slip'}
          onPress={onSlip}
          style={styles.slipButton}
        >
          <TrackerText style={[styles.slipText, isSlip && styles.slipTextActive]}>
            {isSlip ? 'Slipped today · Tap to undo' : 'I slipped today'}
          </TrackerText>
        </Pressable>
        <HabitChain habit={item} today={today} count={12} />
      </View>
    </View>
  );
}

function TodayStreak({ item, today }: { item: TrackerHabit; today: string }) {
  const { days, accent } = todayStreakStatus(item, today);
  const color = accent ? colors[accent] : colors.muted;

  return (
    <View style={styles.todayStreak}>
      {accent ? (
        <View aria-hidden importantForAccessibility="no-hide-descendants">
          <FlameGlyph size={13} color={color} />
        </View>
      ) : null}
      <TrackerText style={[styles.streakText, { color }]}>{days}d streak</TrackerText>
    </View>
  );
}

export function HabitChain({
  habit,
  today,
  count,
}: {
  habit: TrackerHabit;
  today: string;
  count: number;
}) {
  const done = habitCheckins(habit);
  const status = habit.logs[today];
  const totalTarget = habit.targetDays ?? count;
  const filled = Math.min(count, done);
  const slipKeys = Object.values(habit.logs).filter((v) => v === 'slip');
  const todaySlipped = status === 'slip';
  const more = totalTarget > count ? Math.max(0, totalTarget - count) : 0;
  return (
    <View style={styles.dotChain} accessibilityLabel={`${done} days logged`}>
      {Array.from({ length: count }, (_, index) => {
        const isDone = index < filled;
        const isSlipDot = index === filled && todaySlipped;
        const isTodayRing = index === filled && !todaySlipped && status !== 'done';
        return (
          <View
            key={index}
            style={[
              styles.chainDot,
              isDone && styles.chainDone,
              isSlipDot && styles.chainSlip,
              isTodayRing && styles.chainToday,
            ]}
          >
            {isSlipDot ? <TrackerText style={styles.chainSlipMark}>×</TrackerText> : null}
          </View>
        );
      })}
      {more > 0 ? (
        <TrackerText style={styles.chainMore}>+{more}</TrackerText>
      ) : slipKeys.length > 0 && !todaySlipped ? (
        <TrackerText style={styles.chainMore}>{done}d logged</TrackerText>
      ) : null}
    </View>
  );
}

function AndroidCompletedTaskTitle({ title }: { title: string }) {
  const [lines, setLines] = useState<TextLayoutEvent['nativeEvent']['lines']>([]);

  return (
    <View style={styles.taskStrikeClip}>
      <TrackerText
        numberOfLines={3}
        onTextLayout={({ nativeEvent }) => setLines(nativeEvent.lines.slice(0, 3))}
        style={[styles.taskTitleText, styles.struckAndroid]}
      >
        {title}
      </TrackerText>
      {lines.map(({ x, y, width, ascender, xHeight }, index) => (
        <View
          key={index}
          pointerEvents="none"
          style={[styles.taskStrike, { left: x, top: y + ascender - xHeight / 2, width }]}
        />
      ))}
    </View>
  );
}

export function TaskRow({
  item,
  today,
  ids,
  onToggle,
  onEdit,
  onArchive,
  onDelete,
  register,
  getRows,
  onMoveTo,
  onDragStateChange,
}: {
  item: TrackerApi['state']['tasks'][number];
  today: string;
  ids: string[];
  onToggle: () => void;
  onEdit: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
  register: (id: string, node: React.ElementRef<typeof View> | null) => void;
  getRows: () => Promise<ReorderRowBounds[]>;
  onMoveTo: (id: string, targetId: string) => void;
  onDragStateChange?: (dragging: boolean) => void;
}) {
  const due = dueLabel(item.dueDate, today);
  return (
    <View ref={(node) => register(item.id, node)} collapsable={false}>
      <View style={styles.taskRow}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.completed }}
          accessibilityLabel={`${item.completed ? 'Reopen' : 'Complete'} ${item.title}`}
          onPress={onToggle}
          style={styles.taskCheck}
        >
          <View style={[styles.taskCheckBox, item.completed && styles.taskCheckBoxDone]}>
            {item.completed ? <Feather name="check" size={13} color={colors.inverse} /> : null}
          </View>
        </Pressable>
        <ReorderPressable
          rowId={item.id}
          getRows={getRows}
          onMoveTo={onMoveTo}
          onDragStateChange={onDragStateChange}
          reorderDisabled={ids.length < 2}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${item.title}`}
          onPress={onEdit}
          style={styles.taskTitle}
        >
          {item.completed && Platform.OS === 'android' ? (
            <AndroidCompletedTaskTitle key={item.title} title={item.title} />
          ) : (
            <TrackerText numberOfLines={3} style={[styles.taskTitleText, item.completed && styles.struck]}>
              {item.title}
            </TrackerText>
          )}
          <View style={styles.taskMeta}>
            <TrackerText
              style={[
                styles.dueBadge,
                due === 'Today' && styles.dueToday,
                due === 'Tomorrow' && styles.dueTomorrow,
              ]}
            >
              {due}
            </TrackerText>
            <TrackerText style={[styles.small, item.completed && styles.struckStatus]}>
              {item.completed ? 'Done' : 'To do'}
            </TrackerText>
          </View>
        </ReorderPressable>
        {onArchive || onDelete ? (
          <View style={styles.taskActions}>
            {onArchive ? (
              <MiniButton subtle label={`Archive ${item.title}`} icon="archive" onPress={onArchive} />
            ) : null}
            {onDelete ? (
              <MiniButton subtle label={`Delete ${item.title}`} icon="trash" onPress={onDelete} />
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
