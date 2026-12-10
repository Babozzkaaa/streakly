import React, { Component, type ReactNode } from 'react';
import { useFonts } from 'expo-font';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { initDatabase } from './src/shared/db';
import { colors } from './src/shared/theme';
import Button from './src/shared/ui/Button';
import TrackerText, { trackerFonts, TrackerFontsReady } from './src/shared/ui/TrackerText';
import RootNavigator from './src/navigation/RootNavigator';

class StartupBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <SafeAreaView style={styles.error}>
        <TrackerText accessibilityRole="alert" style={styles.title}>
          Streakly couldn’t open your tracker
        </TrackerText>
        <TrackerText style={styles.detail}>Check your device storage and try again.</TrackerText>
        <Button title="Try again" onPress={() => this.setState({ error: null })} />
      </SafeAreaView>
    );
  }
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts(trackerFonts);
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <TrackerFontsReady.Provider value={fontsLoaded}>
        {fontsLoaded || fontError ? (
          <StartupBoundary>
            <SQLiteProvider databaseName="streakly.db" onInit={initDatabase}>
              <NavigationContainer theme={DarkTheme}>
                <RootNavigator />
              </NavigationContainer>
            </SQLiteProvider>
          </StartupBoundary>
        ) : (
          <SafeAreaView style={styles.error}>
            <ActivityIndicator color={colors.sky} accessibilityLabel="Loading Streakly" />
          </SafeAreaView>
        )}
      </TrackerFontsReady.Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  error: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: { color: colors.ink, fontWeight: '800', fontSize: 20, textAlign: 'center' },
  detail: { color: colors.muted, fontSize: 14, textAlign: 'center' },
});
