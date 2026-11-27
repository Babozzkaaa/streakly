import React from 'react';
import { useColorScheme } from 'react-native';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDatabase } from './src/shared/db';
import { useColors } from './src/shared/theme';
import RootNavigator from './src/navigation/RootNavigator';

function AppShell() {
  const scheme = useColorScheme();
  const c = useColors();
  const baseTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      background: c.bg,
      card: c.bg,
      text: c.ink,
      border: c.border,
      primary: c.ink,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName="streakly.db" onInit={initDatabase}>
        <AppShell />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}
