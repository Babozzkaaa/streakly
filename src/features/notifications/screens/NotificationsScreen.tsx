import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { TrackerApi } from '../../../shared/tracker';
import { colors } from '../../../shared/theme';
import Button from '../../../shared/ui/Button';
import TrackerPage, { trackerPageStyles as styles } from '../../../shared/ui/TrackerPage';
import TrackerText from '../../../shared/ui/TrackerText';
import { TrophyGlyph } from '../../../shared/ui/V8Icons';

export default function NotificationsScreen({
  tracker,
  onBack,
  onSettings,
  backLabel,
}: {
  tracker: TrackerApi;
  onBack: () => void;
  onSettings: () => void;
  backLabel?: string;
}) {
  const notifications = tracker.state.notificationInbox;
  const { enabled, milestoneEnabled } = tracker.state.notifications;
  const disabled = tracker.loading || tracker.pending;
  return (
    <TrackerPage
      title="Notifications"
      backLabel={backLabel}
      onBack={onBack}
    >
      {tracker.error ? (
        <TrackerText accessibilityRole="alert" style={styles.error}>
          {tracker.error}
        </TrackerText>
      ) : null}
      {notifications.map((item) => (
        <View key={item.goalId} style={[styles.card, local.notification]}>
          <View style={local.topRow}>
            <View style={local.iconBox}>
              <TrophyGlyph size={17} color={colors.muted} />
            </View>
            <View style={local.copy}>
              <TrackerText face="display" style={local.cardTitle}>Goal completed</TrackerText>
              <TrackerText style={local.cardMeta}>{item.habitTitle}</TrackerText>
            </View>
            <TrackerText style={[local.badge, item.unread && local.unread]}>
              {item.unread ? 'Unread' : 'Read'}
            </TrackerText>
          </View>
          <View style={local.actions}>
            {item.unread ? (
              <TextAction
                label="Mark as read"
                disabled={disabled}
                onPress={() => void tracker.readNotifications(item.goalId).catch(() => {})}
              />
            ) : null}
            <TextAction
              label="Delete"
              danger
              disabled={disabled}
              onPress={() => void tracker.dismissNotification(item.goalId).catch(() => {})}
            />
          </View>
        </View>
      ))}
      {!tracker.loading && !tracker.error && !notifications.length ? (
        <View style={[styles.card, local.notification]}>
          <TrackerText face="display" style={local.cardTitle}>No notifications yet</TrackerText>
          <TrackerText style={styles.body}>
            {enabled && milestoneEnabled
              ? 'Goal completion alerts will appear here.'
              : 'Turn on goal completion alerts in Notification settings.'}
          </TrackerText>
        </View>
      ) : null}
      <Button title="Notification settings" variant="secondary" onPress={onSettings} />
    </TrackerPage>
  );
}

function TextAction({
  label,
  icon,
  danger,
  disabled,
  onPress,
}: {
  label: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
  danger?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={local.action}
    >
      {icon ? <Feather name={icon} size={15} color={danger ? colors.muted : colors.sky} /> : null}
      <TrackerText style={[local.actionText, danger && local.actionMuted]}>{label}</TrackerText>
    </Pressable>
  );
}

const local = StyleSheet.create({
  notification: { padding: 14, gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  cardTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  cardMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' },
  action: {
    alignSelf: 'flex-start',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    borderRadius: 8,
  },
  actionText: { color: colors.sky, fontSize: 13, fontWeight: '600' },
  actionMuted: { color: colors.muted },
  badge: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  unread: { color: colors.emerald, backgroundColor: 'rgba(52, 211, 153, 0.14)' },
});
