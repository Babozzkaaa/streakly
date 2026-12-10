import React, { useEffect, useState, type ReactNode } from 'react';
import { Feather } from '@expo/vector-icons';
import { Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatDayLabel } from '../lib/formatDay';
import { colors } from '../shared/theme';
import type { TrackerTab } from '../shared/tracker';
import TrackerText from '../shared/ui/TrackerText';
import { TabGlyph } from '../shared/ui/V8Icons';

const tabs: { id: TrackerTab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'habits', label: 'Habits' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'insights', label: 'Insights' },
];

export const tabLabels: Record<TrackerTab, string> = {
  today: 'Today',
  habits: 'Habits',
  tasks: 'Tasks',
  insights: 'Insights',
};

export default function TrackerShell({
  today,
  selectedTab,
  hasInboxItems,
  settingsOpen,
  inboxOpen,
  onTab,
  onSettings,
  onInbox,
  children,
}: {
  today: string;
  selectedTab?: TrackerTab;
  hasInboxItems: boolean;
  settingsOpen: boolean;
  inboxOpen: boolean;
  onTab: (tab: TrackerTab) => void;
  onSettings: () => void;
  onInbox: () => void;
  children: ReactNode;
}) {
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
  const hideFooter = keyboardVisible && (selectedTab === 'habits' || selectedTab === 'tasks');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <SafeAreaView style={styles.page} edges={hideFooter ? ['top', 'left', 'right'] : undefined}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to Today"
          onPress={() => onTab('today')}
          style={({ pressed }) => [styles.brand, pressed && styles.brandPressed]}
        >
          <Image source={require('../../assets/streakly-mark.png')} style={styles.mark} accessibilityIgnoresInvertColors />
          <View style={styles.brandCopy}>
            <TrackerText face="display" accessibilityRole="header" style={styles.wordmark}>
              Streakly
            </TrackerText>
            <TrackerText style={styles.date}>{formatDayLabel(today)}</TrackerText>
          </View>
        </Pressable>
        <View style={styles.actions}>
          <HeaderAction
            label="Notifications"
            icon="bell"
            active={inboxOpen}
            badge={hasInboxItems}
            onPress={onInbox}
          />
          <HeaderAction
            label="Settings"
            icon="settings"
            active={settingsOpen}
            onPress={onSettings}
          />
        </View>
      </View>
      <KeyboardAvoidingView style={styles.content} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        {children}
      </KeyboardAvoidingView>
      {!hideFooter ? (
        <View style={styles.footer}>
          <View accessibilityRole="tablist" accessibilityLabel="Primary navigation" style={styles.tray}>
            {tabs.map(({ id, label }) => {
              const selected = selectedTab === id;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="tab"
                  accessibilityLabel={label}
                  accessibilityState={{ selected }}
                  onPress={() => onTab(id)}
                  style={({ pressed }) => [
                    styles.tab,
                    selected && styles.selected,
                    pressed && styles.pressed,
                  ]}
                >
                  <TabGlyph tab={id} color={selected ? colors.sky : colors.muted} />
                  <TrackerText style={[styles.tabLabel, selected && styles.selectedLabel]}>
                    {label}
                  </TrackerText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function HeaderAction({
  label,
  icon,
  active,
  badge,
  onPress,
}: {
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  active: boolean;
  badge?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={badge ? 'Unread notifications' : undefined}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={styles.headerAction}
    >
      <View style={[styles.tile, active && styles.activeTile]}>
        <Feather name={icon} size={18} color={active ? colors.ink : colors.muted} />
      </View>
      {badge ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', backgroundColor: colors.bg },
  content: { flex: 1 },
  header: {
    paddingTop: 4,
    paddingBottom: 12,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  brand: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandCopy: { flexShrink: 1, gap: 2 },
  brandPressed: { opacity: 0.7 },
  mark: { width: 36, height: 36, tintColor: colors.ink },
  wordmark: { color: colors.ink, fontSize: 24, fontWeight: '800', letterSpacing: -0.6, lineHeight: 29 },
  date: { color: colors.muted, fontSize: 13, fontWeight: '500', lineHeight: 17 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerAction: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTile: { backgroundColor: colors.blueSoft, borderColor: colors.blueRing },
  dot: {
    position: 'absolute',
    top: 8,
    right: 8,
    height: 8,
    width: 8,
    borderRadius: 4,
    backgroundColor: colors.amber,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  footer: {
    paddingHorizontal: 12,
    paddingBottom: 6,
    backgroundColor: colors.bg,
  },
  tray: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 4,
    padding: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.nav,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    borderRadius: 8,
    gap: 3,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 5,
  },
  selected: { backgroundColor: colors.blueSoft },
  pressed: { backgroundColor: colors.surfaceHover },
  tabLabel: { fontSize: 12, fontWeight: '600', lineHeight: 14, color: colors.muted },
  selectedLabel: { color: colors.ink, fontWeight: '800' },
});
