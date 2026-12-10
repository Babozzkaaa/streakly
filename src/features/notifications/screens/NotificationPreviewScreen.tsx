import React, { useEffect, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatDayLabel } from '../../../lib/formatDay';
import { colors } from '../../../shared/theme';
import {
  previewScheduleDefaults,
  type PreviewScheduleKey,
  type TrackerApi,
} from '../../../shared/tracker';
import { isPreviewTime } from '../../../lib/trackerValidation';
import { getPreviewSamples } from '../../../lib/trackerPreview';
import TrackerPage, { TrackerAction, trackerPageStyles as styles } from '../../../shared/ui/TrackerPage';
import TrackerText, { TrackerInput } from '../../../shared/ui/TrackerText';
import { TrophyGlyph } from '../../../shared/ui/V8Icons';
import { V8Toggle } from '../../settings/screens/SettingsScreen';

const schedules = {
  risk: {
    label: 'Streak risk',
    channel: 'Streak Risk',
    title: 'Streak-at-Risk Alert',
    time: '22:30',
    detail: 'Urgent nudge when an active streak is unlogged',
    icon: 'alert-triangle' as const,
  },
  evening: {
    label: 'Evening',
    channel: 'Evening',
    title: 'Evening Streak Guard',
    time: '21:00',
    detail: 'Wrap-up check before winding down',
    icon: 'clock' as const,
  },
  morning: {
    label: 'Morning',
    channel: 'Morning',
    title: 'Morning Kickoff',
    time: '08:00',
    detail: 'Daily summary of open habits and due tasks',
    icon: 'sun' as const,
  },
  milestone: {
    label: 'Goal complete',
    channel: 'Goal Completion',
    title: 'Goal Completion',
    time: '15:44',
    detail: 'Celebrate reaching a timed goal',
    icon: 'award' as const,
  },
} as const;
type Scenario = keyof typeof schedules;

export default function NotificationPreviewScreen({
  tracker,
  onBack,
}: {
  tracker: TrackerApi;
  onBack: () => void;
}) {
  const [selected, setSelected] = useState<Scenario>('risk');
  const [expandedMap, setExpandedMap] = useState<Record<Scenario, boolean>>({
    risk: true,
    evening: false,
    morning: false,
    milestone: false,
  });
  const [display, setDisplay] = useState<'banner' | 'lockscreen' | null>(null);
  const [notice, setNotice] = useState('');
  const config = tracker.state.previewSchedules ?? previewScheduleDefaults;
  const [timeDrafts, setTimeDrafts] = useState<Partial<Record<PreviewScheduleKey, string>>>({});
  const scenarioKeys = Object.keys(schedules) as Scenario[];
  const date = formatDayLabel(tracker.today);
  const samples = getPreviewSamples(tracker.state, tracker.today);

  const timeFor = (key: Scenario) => (key === 'milestone' ? schedules.milestone.time : config[key].time);
  const enabledFor = (key: Scenario) =>
    tracker.state.notifications.enabled &&
    (key === 'milestone' ? tracker.state.notifications.milestoneEnabled : config[key].enabled);

  useEffect(() => {
    if (display !== 'banner') return;
    const timer = setTimeout(() => setDisplay(null), 7500);
    return () => clearTimeout(timer);
  }, [display]);

  const picker = (
    <View style={local.scenarios}>
      {scenarioKeys.map((key) => {
        const active = key === selected;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              setSelected(key);
              setExpandedMap((prev) => ({ ...prev, [key]: true }));
            }}
            style={[local.scenarioChip, active && local.scenarioChipActive]}
          >
            <TrackerText numberOfLines={1} style={[local.scenarioText, active && local.scenarioTextActive]}>
              {schedules[key].label}
            </TrackerText>
          </Pressable>
        );
      })}
    </View>
  );

  const renderNotifCard = (key: Scenario, context: 'feed' | 'headsup' | 'lockscreen') => {
    const meta = schedules[key];
    const scenario = samples[key];
    const expanded = context !== 'lockscreen' || expandedMap[key];
    const focused = context === 'lockscreen' && selected === key;
    const enabled = enabledFor(key);
    return (
      <View
        key={key}
        style={[
          context === 'headsup' ? local.headsUpCard : local.notifCard,
          focused && local.notifCardFocused,
        ]}
      >
        <View style={local.notifTop}>
          <View style={local.notifMeta}>
            <View style={local.appBadge}>
              {key === 'milestone' ? (
                <TrophyGlyph size={17} color={colors.muted} />
              ) : (
                <Feather name={meta.icon} size={17} color={colors.muted} />
              )}
            </View>
            <TrackerText style={local.appLabel}>Streakly · {meta.channel}</TrackerText>
          </View>
          <TrackerText style={local.notifTime}>
            {context === 'headsup' ? 'Now' : timeFor(key)}
          </TrackerText>
          {context === 'headsup' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss notification"
              onPress={() => setDisplay(null)}
              style={local.expandBtn}
            >
              <Feather name="x" size={16} color={colors.muted} />
            </Pressable>
          ) : context === 'lockscreen' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${expanded ? 'Collapse' : 'Expand'} ${meta.channel} notification`}
              accessibilityState={{ expanded }}
              onPress={() => setExpandedMap((prev) => ({ ...prev, [key]: !prev[key] }))}
              style={local.expandBtn}
            >
              <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        <TrackerText face="display" style={local.notifTitle}>{scenario.title}</TrackerText>
        <TrackerText numberOfLines={expanded ? undefined : 2} style={local.notifBody}>
          {scenario.body}
        </TrackerText>
        {context === 'feed' && !enabled ? (
          <View style={local.statusRow}>
            <TrackerText style={local.statusPill}>Paused</TrackerText>
          </View>
        ) : null}
        {expanded && scenario.actions.length ? (
          <View style={local.notifActions}>
            {scenario.actions.map((action, idx) => (
              <Pressable
                key={action}
                accessibilityRole="button"
                onPress={() => {
                  setDisplay(null);
                  setNotice(`Preview action: ${action}`);
                }}
                style={[local.actionBtn, idx === 0 && local.actionBtnPrimary]}
              >
                <TrackerText style={[local.actionBtnText, idx === 0 && local.actionBtnPrimaryText]}>
                  {action}
                </TrackerText>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <TrackerPage title="Android Push Preview" backLabel="Settings" onBack={onBack}>
      {tracker.error ? (
        <TrackerText accessibilityRole="alert" style={styles.error}>
          {tracker.error}
        </TrackerText>
      ) : null}
      <View style={[styles.card, styles.padded]}>
        <TrackerText style={local.emptyTitle}>Development only</TrackerText>
        <TrackerText style={styles.body}>
          Preview sample Android banners and lock-screen alerts here.
        </TrackerText>
      </View>
      <View style={local.previewGroup}>
        <TrackerText face="display" style={styles.section}>Notification appearance</TrackerText>
        {picker}
        <View style={local.previewStack}>
          {renderNotifCard(selected, 'feed')}
          <View style={local.pairRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setExpandedMap((prev) => ({ ...prev, [selected]: true }));
                setDisplay('banner');
              }}
              style={local.pairBtn}
            >
              <Feather name="bell" size={15} color={colors.ink} />
              <TrackerText style={local.pairBtnText}>Test banner</TrackerText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setExpandedMap((prev) => ({ ...prev, [selected]: true }));
                setDisplay('lockscreen');
              }}
              style={local.pairBtn}
            >
              <Feather name="lock" size={15} color={colors.ink} />
              <TrackerText style={local.pairBtnText}>Test lockscreen</TrackerText>
            </Pressable>
          </View>
        </View>
        {notice ? (
          <TrackerText accessibilityLiveRegion="polite" style={styles.body}>
            {notice}
          </TrackerText>
        ) : null}
      </View>
      <View style={styles.group}>
        <TrackerText face="display" style={styles.section}>Preview schedules</TrackerText>
        <View style={styles.card}>
          {(['morning', 'evening', 'risk'] as const).map((key, idx) => (
            <View key={key}>
              {idx > 0 ? <View style={styles.divider} /> : null}
              <TrackerAction title={schedules[key].title} detail={schedules[key].detail}>
                <V8Toggle
                  label={schedules[key].title}
                  value={config[key].enabled}
                  disabled={tracker.loading || tracker.pending}
                  onChange={(value) =>
                    void tracker.setPreviewSchedule(key, { enabled: value }).catch(() => {})
                  }
                />
              </TrackerAction>
              <View style={local.timeRow}>
                <TrackerText style={local.timeLabel}>Sample time</TrackerText>
                <TrackerInput
                  accessibilityLabel={`${schedules[key].title} sample time`}
                  value={timeDrafts[key] ?? config[key].time}
                  autoCorrect={false}
                  placeholder="HH:MM"
                  placeholderTextColor={colors.placeholder}
                  maxLength={5}
                  style={local.timeChipInput}
                  onChangeText={(value) => setTimeDrafts((current) => ({ ...current, [key]: value }))}
                  onBlur={() => {
                    const time = timeDrafts[key];
                    if (isPreviewTime(time) && time !== config[key].time) {
                      void tracker.setPreviewSchedule(key, { time }).catch(() => {});
                    }
                  }}
                />
              </View>
              {!isPreviewTime(timeDrafts[key] ?? config[key].time) ? (
                <TrackerText style={[styles.error, local.timeErr]}>Enter HH:MM</TrackerText>
              ) : null}
            </View>
          ))}
        </View>
      </View>
      <Modal
        visible={display !== null}
        transparent={display === 'banner'}
        animationType="fade"
        onRequestClose={() => setDisplay(null)}
      >
        <SafeAreaView style={display === 'lockscreen' ? local.lock : local.banner}>
          {display === 'lockscreen' ? (
            <>
              <View style={local.lockTop}>
                <Feather name="lock" size={16} color={colors.muted} />
                <TrackerText face="display" style={local.clock}>{timeFor(selected)}</TrackerText>
                <TrackerText style={local.lockDate}>{date} · Streakly Alerts</TrackerText>
              </View>
              {picker}
              <ScrollView style={local.lockScroll} contentContainerStyle={local.lockStack}>
                {scenarioKeys.map((key) => renderNotifCard(key, 'lockscreen'))}
              </ScrollView>
              <View style={local.lockFooter}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDisplay(null)}
                  style={local.unlockBtn}
                >
                  <Feather name="unlock" size={17} color={colors.white} />
                  <TrackerText style={local.unlockText}>Unlock to Streakly</TrackerText>
                </Pressable>
              </View>
            </>
          ) : (
            <Pressable style={local.bannerInner} onPress={() => setDisplay(null)}>
              <Pressable onPress={(e) => e.stopPropagation()} style={local.notification}>
                {renderNotifCard(selected, 'headsup')}
              </Pressable>
            </Pressable>
          )}
        </SafeAreaView>
      </Modal>
    </TrackerPage>
  );
}

const local = StyleSheet.create({
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  previewGroup: { gap: 12 },
  previewStack: { gap: 9 },
  scenarios: {
    flexDirection: 'row',
    gap: 2,
    padding: 3,
    borderRadius: 8,
    backgroundColor: colors.inset,
  },
  scenarioChip: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 3,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scenarioChipActive: {
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  scenarioText: { color: colors.muted, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  scenarioTextActive: { color: colors.ink },
  notifCard: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outline,
    gap: 8,
  },
  notifCardFocused: { borderColor: colors.blueRing },
  headsUpCard: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#1C222B',
    borderWidth: 1,
    borderColor: colors.strongOutline,
    gap: 8,
  },
  notifTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  notifMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 },
  appBadge: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  appLabel: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  notifTime: { color: colors.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
  expandBtn: { width: 44, height: 44, marginVertical: -10, marginRight: -8, alignItems: 'center', justifyContent: 'center' },
  notifTitle: { color: colors.ink, fontSize: 17, fontWeight: '700', lineHeight: 23 },
  notifBody: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  statusRow: { flexDirection: 'row' },
  statusPill: {
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
    color: colors.muted,
    overflow: 'hidden',
  },
  notifActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 8,
  },
  actionBtn: {
    minHeight: 44,
    paddingHorizontal: 9,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  actionBtnPrimary: { backgroundColor: colors.blueSoft, borderColor: colors.blueRing },
  actionBtnText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  actionBtnPrimaryText: { color: colors.sky },
  pairRow: { flexDirection: 'row', gap: 8 },
  pairBtn: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pairBtnText: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  timeLabel: { color: colors.muted, fontSize: 13 },
  timeChipInput: {
    minHeight: 44,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.inset,
    borderWidth: 1,
    borderColor: colors.outline,
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
    minWidth: 82,
    textAlign: 'center',
  },
  timeErr: { paddingHorizontal: 14, paddingBottom: 10 },
  lock: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingTop: 12,
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 14,
  },
  lockTop: { alignItems: 'center', gap: 4 },
  clock: { fontSize: 58, lineHeight: 60, fontWeight: '700', color: '#F4F7FB', letterSpacing: -1.8 },
  lockDate: { color: colors.muted, fontSize: 14, fontWeight: '500' },
  lockScroll: { flex: 1 },
  lockStack: { gap: 10, paddingBottom: 4 },
  lockFooter: { alignItems: 'center', paddingTop: 2 },
  unlockBtn: {
    minHeight: 46,
    paddingHorizontal: 22,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unlockText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  banner: { flex: 1, backgroundColor: 'transparent' },
  bannerInner: { flex: 1, paddingHorizontal: 10, paddingTop: 8 },
  notification: { width: '100%' },
});
