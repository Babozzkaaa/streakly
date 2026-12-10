import React, { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../../shared/theme';
import type { TrackerApi } from '../../../shared/tracker';
import TrackerPage, { TrackerAction, trackerPageStyles as styles } from '../../../shared/ui/TrackerPage';
import TrackerText from '../../../shared/ui/TrackerText';

export function SettingsScreen({
  tracker,
  onBack,
  onArchive,
  onBackup,
  onPreview,
  onGuide,
  backLabel,
}: {
  tracker: TrackerApi;
  onBack: () => void;
  onArchive: () => void;
  onBackup: (mode: 'import' | 'export') => void;
  onPreview?: () => void;
  onGuide: () => void;
  backLabel?: string;
}) {
  const archived = [...tracker.state.habits, ...tracker.state.tasks].filter(
    (item) => item.archivedAt,
  ).length;
  const settings = tracker.state.notifications;
  const disabled = tracker.loading || tracker.pending;

  return (
    <TrackerPage title="Settings" subtitle="Preferences, Archive & Backup" backLabel={backLabel} onBack={onBack}>
      {tracker.error ? (
        <TrackerText accessibilityRole="alert" style={styles.error}>
          {tracker.error}
        </TrackerText>
      ) : null}
      <Group title="Today">
        <TrackerAction
          title="Hide completed tasks"
          detail="Completed tasks stay available in the Tasks tab"
        >
          <Toggle
            label="Hide completed tasks on Today"
            disabled={disabled}
            value={tracker.state.hideCompletedTodayTasks ?? false}
            onChange={(value) => void tracker.setHideCompletedTodayTasks(value).catch(() => {})}
          />
        </TrackerAction>
      </Group>
      <Group title="Records & Archive">
        <TrackerAction
          glyph="archive"
          title="Archived Goals & Tasks"
          detail={`${archived} saved record${archived === 1 ? '' : 's'} · Restore or delete`}
          onPress={onArchive}
        >
          <View style={local.archiveEnd}>
            <TrackerText style={local.archiveCount}>{archived}</TrackerText>
            <Feather name="chevron-right" size={17} color={colors.muted} />
          </View>
        </TrackerAction>
      </Group>
      <Group title="Notifications">
        <TrackerAction
          title="In-app Notifications"
          detail="Receive new alerts in the Streakly inbox"
        >
          <Toggle
            label="Enable notifications"
            disabled={disabled}
            value={settings.enabled}
            onChange={(value) => void tracker.setPreference('enabled', value).catch(() => {})}
          />
        </TrackerAction>
        <View style={styles.divider} />
        <TrackerAction
          title="Goal Completion"
          detail="Show when a timed goal reaches its check-in target"
        >
          <Toggle
            label="Goal completion notifications"
            disabled={disabled || !settings.enabled}
            value={settings.milestoneEnabled}
            onChange={(value) =>
              void tracker.setPreference('milestoneEnabled', value).catch(() => {})
            }
          />
        </TrackerAction>
      </Group>
      {onPreview ? (
        <Group title="Development">
          <TrackerAction
            title="Android Push Preview"
            detail="Banner, lock screen and sample schedules"
            onPress={onPreview}
          />
        </Group>
      ) : null}
      <Group title="Backup & Data">
        <TrackerAction
          title="Export Backup (JSON)"
          detail="Download or copy your habits, tasks, and archive"
          onPress={() => onBackup('export')}
          disabled={disabled}
        />
        <View style={styles.divider} />
        <TrackerAction
          title="Import Backup (JSON)"
          detail="Restore from a saved .json snapshot"
          onPress={() => onBackup('import')}
          disabled={disabled}
        />
      </Group>
      <Group title="About & Guide">
        <TrackerAction
          title="How Streakly Works"
          detail="Quick overview of matrix check-ins & alerts"
          onPress={onGuide}
        />
      </Group>
    </TrackerPage>
  );
}

export function GuideScreen({ onBack }: { onBack: () => void }) {
  return (
    <TrackerPage title="How Streakly Works" backLabel="Settings" onBack={onBack}>
      {[
        ['Today', 'See your open items, check in to your habits, and complete tasks due today.'],
        [
          'Daily habits and timed goals',
          'Habits repeat each day. Timed goals complete when you log the target number of check-ins. A slip resets the current streak.',
        ],
        [
          'Habit Matrix',
          'Switch between Week and Month. Tap a date starting from the habit’s start day to check it in or undo it. Tap the habit name for details.',
        ],
        [
          'Tasks',
          'Pick Today, Tomorrow or This week when creating a task. A completed task can be reopened.',
        ],
        [
          'Streak Insights',
          'Switch between 7 and 30 days to see daily completion, habit health and milestones.',
        ],
        [
          'Archive and backup',
          'Archive an item to keep its history. Restore it in Settings or export a JSON snapshot of your records.',
        ],
        ['Notifications', 'Your inbox shows goal completion when notifications are enabled.'],
      ].map(([title, detail]) => (
        <Group key={title} title={title}>
          <TrackerText style={[styles.body, styles.padded]}>{detail}</TrackerText>
        </Group>
      ))}
    </TrackerPage>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <TrackerText face="display" accessibilityRole="header" style={styles.section}>
        {title}
      </TrackerText>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

export function V8Toggle({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      aria-checked={value}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[local.toggleHit, disabled && local.disabled]}
    >
      <View style={[local.toggle, value && local.toggleOn]}>
        <View style={[local.knob, value && local.knobOn]} />
      </View>
    </Pressable>
  );
}

const Toggle = V8Toggle;

const local = {
  toggleHit: { width: 54, height: 44, alignItems: 'center' as const, justifyContent: 'flex-end' as const, flexDirection: 'row' as const },
  toggle: {
    width: 54,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.surfaceHover,
    padding: 3,
    justifyContent: 'center' as const,
  },
  toggleOn: { backgroundColor: colors.blue, borderColor: '#3B82F6' },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.muted },
  knobOn: { alignSelf: 'flex-end' as const, backgroundColor: colors.white },
  disabled: { opacity: 0.48 },
  archiveEnd: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  archiveCount: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700' as const,
    backgroundColor: colors.surface,
    borderRadius: 999,
    overflow: 'hidden' as const,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontVariant: ['tabular-nums' as const],
  },
};
