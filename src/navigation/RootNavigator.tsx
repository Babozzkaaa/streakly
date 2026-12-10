import React, { useState } from 'react';
import { StackActions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ArchivedScreen from '../features/goals/screens/ArchivedScreen';
import HomeScreen from '../features/home/HomeScreen';
import { useTracker } from '../features/home/hooks/useTracker';
import NotificationsScreen from '../features/notifications/screens/NotificationsScreen';
import BackupScreen from '../features/settings/screens/BackupScreen';
import { GuideScreen, SettingsScreen } from '../features/settings/screens/SettingsScreen';
import { colors } from '../shared/theme';
import type { TrackerTab } from '../shared/tracker';
import TrackerShell, { tabLabels } from './TrackerShell';

export type RootStackParamList = {
  Home: undefined;
  Settings: undefined;
  Archived: undefined;
  Notifications: undefined;
  NotificationPreview: undefined;
  Backup: { mode: 'import' | 'export' };
  Guide: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const showPushPreview = __DEV__ && process.env.EXPO_PUBLIC_ANDROID_PUSH_PREVIEW === '1';

export default function RootNavigator() {
  const tracker = useTracker();
  const [tab, setTab] = useState<TrackerTab>('today');
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
      layout={({ state, navigation, children }) => {
        const active = state.routes[state.index].name;
        const settingsOpen = active !== 'Home' && active !== 'Notifications';
        const inboxOpen = active === 'Notifications';
        const returnHome = () => {
          if (active !== 'Home') navigation.dispatch(StackActions.popTo('Home'));
        };
        return (
          <TrackerShell
            today={tracker.today}
            selectedTab={active === 'Home' ? tab : undefined}
            hasInboxItems={tracker.state.notificationInbox.some((item) => item.unread)}
            settingsOpen={settingsOpen}
            inboxOpen={inboxOpen}
            onTab={(next) => {
              setTab(next);
              returnHome();
            }}
            onSettings={() => {
              returnHome();
              if (!settingsOpen) navigation.navigate('Settings');
            }}
            onInbox={() => {
              returnHome();
              if (!inboxOpen) navigation.navigate('Notifications');
            }}
          >
            {children}
          </TrackerShell>
        );
      }}
    >
      <Stack.Screen name="Home">
        {() => <HomeScreen tracker={tracker} tab={tab} onTabChange={setTab} />}
      </Stack.Screen>
      <Stack.Screen name="Settings">
        {({ navigation }) => (
          <SettingsScreen
            tracker={tracker}
            backLabel={tabLabels[tab]}
            onBack={navigation.goBack}
            onArchive={() => navigation.navigate('Archived')}
            onBackup={(mode) => navigation.navigate('Backup', { mode })}
            onPreview={showPushPreview ? () => navigation.navigate('NotificationPreview') : undefined}
            onGuide={() => navigation.navigate('Guide')}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Archived">
        {({ navigation }) => <ArchivedScreen tracker={tracker} onBack={navigation.goBack} />}
      </Stack.Screen>
      <Stack.Screen name="Notifications">
        {({ navigation }) => (
          <NotificationsScreen
            tracker={tracker}
            backLabel={tabLabels[tab]}
            onBack={navigation.goBack}
            onSettings={() => {
              navigation.dispatch(StackActions.popTo('Home'));
              navigation.navigate('Settings');
            }}
          />
        )}
      </Stack.Screen>
      {showPushPreview ? (
        <Stack.Screen name="NotificationPreview">
          {({ navigation }) => {
            const NotificationPreviewScreen = require('../features/notifications/screens/NotificationPreviewScreen').default;
            return <NotificationPreviewScreen tracker={tracker} onBack={navigation.goBack} />;
          }}
        </Stack.Screen>
      ) : null}
      <Stack.Screen name="Backup">
        {({ navigation, route }) => (
          <BackupScreen tracker={tracker} mode={route.params.mode} onBack={navigation.goBack} />
        )}
      </Stack.Screen>
      <Stack.Screen name="Guide">
        {({ navigation }) => <GuideScreen onBack={navigation.goBack} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
