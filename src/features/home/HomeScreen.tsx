import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { Colors, useColors } from '../../shared/theme';
import { useToday } from '../../shared/hooks/useToday';
import { useGoals } from '../goals/hooks/useGoals';
import { useCheckins } from '../checkins/hooks/useCheckins';
import { useReminder } from '../reminders/hooks/useReminder';
import { exportDatabase } from '../backup/export';
import { importDatabase } from '../backup/import';
import { calcStreak, daysRemaining } from '../../lib/streak';
import { formatDayLabel } from '../../lib/formatDay';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import BrandHeader from './components/BrandHeader';
import Fab from './components/Fab';
import GoalCard from './components/GoalCard';
import Button from '../../shared/ui/Button';
import ReminderSheet from '../reminders/components/ReminderSheet';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const db = useSQLiteContext();
  const today = useToday();
  const { goals, archivedCount, loading, autoStatus, refresh: refreshGoals } = useGoals();
  const { checkIn: doCheckIn, getDates, getSlips, loadAllDates } = useCheckins();
  const { time: reminderTime, enable, disable } = useReminder();
  const [reminderVisible, setReminderVisible] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  useFocusEffect(
    useCallback(() => {
      autoStatus(today);
      loadAllDates();
    }, [autoStatus, loadAllDates, today]),
  );

  const doneTodayCount = useMemo(
    () =>
      goals.reduce(
        (sum, goal) => sum + (getDates(goal.id).includes(today) ? 1 : 0),
        0,
      ),
    [goals, getDates, today],
  );

  const totalCount = goals.length;
  const leftToday = totalCount - doneTodayCount;
  const leftLabel = leftToday === 1 ? '1 goal left today' : `${leftToday} goals left today`;

  const handleCheckIn = (goalId: number) => {
    doCheckIn(goalId, today);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={c.ink} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <BrandHeader
          dateLabel={formatDayLabel(today)}
          archivedCount={archivedCount}
          reminderOn={reminderTime !== null}
          onOpenArchived={() => navigation.navigate('Archived')}
          onOpenReminder={() => setReminderVisible(true)}
          onExport={async () => {
            const result = await exportDatabase();
            if (result !== 'shared') {
              setStatusMessage(
                result === 'missing'
                  ? 'No database file found yet.'
                  : 'Sharing is not available on this device.',
              );
            } else {
              setStatusMessage('');
            }
          }}
          onImport={async () => {
            const result = await importDatabase(db);
            if (result === 'imported') {
              setStatusMessage('Backup imported.');
              await Promise.all([refreshGoals(), loadAllDates()]);
            } else if (result === 'invalid') {
              setStatusMessage('That file is not a valid Streakly backup.');
            } else {
              setStatusMessage('');
            }
          }}
        />

        <View style={styles.hero}>
          <Text style={styles.heroLabel}>TODAY’S PROGRESS</Text>
          <Text style={styles.heroNumber}>
            {doneTodayCount} / {totalCount}
          </Text>
          <Text style={styles.heroQuote}>
            {totalCount === 0
              ? 'Add your first goal to start tracking.'
              : leftLabel}
          </Text>
          {statusMessage !== '' ? (
            <Text style={[styles.heroQuote, styles.heroError]}>
              {statusMessage}
            </Text>
          ) : null}
        </View>

        <Text style={styles.sectionLabel}>ACTIVE GOALS</Text>

        {goals.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="flag-outline" size={30} color={c.placeholder} />
            <Text style={styles.emptyTitle}>Start your first goal</Text>
            <Text style={styles.emptyBody}>
              Pick one thing you want to stop, commit to a duration, and check in
              every day to keep the chain alive.
            </Text>
            <Button
              title="New Goal"
              icon="add"
              variant="secondary"
              onPress={() => navigation.navigate('NewGoal')}
              style={styles.emptyButton}
            />
          </View>
        ) : (
          goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              checkinDates={getDates(goal.id)}
              slipDates={getSlips(goal.id)}
              daysRemaining={daysRemaining(goal, today, getDates(goal.id).includes(today))}
              doneToday={getDates(goal.id).includes(today)}
              slippedToday={getSlips(goal.id).includes(today)}
              streak={calcStreak(new Set(getDates(goal.id)), today)}
              onCheckIn={() => handleCheckIn(goal.id)}
              onSlip={() => doCheckIn(goal.id, today, 'slip')}
              onPress={() =>
                navigation.navigate('GoalDetail', { goalId: goal.id })
              }
            />
          ))
        )}
      </ScrollView>

      {goals.length > 0 ? (
        <Fab label="New Goal" onPress={() => navigation.navigate('NewGoal')} />
      ) : null}

      <ReminderSheet
        visible={reminderVisible}
        time={reminderTime}
        onSelect={async (hour, minute) => {
          const ok = await enable(hour, minute);
          setStatusMessage(ok ? '' : 'Notification permission denied.');
          setReminderVisible(false);
        }}
        onDisable={async () => {
          await disable();
          setReminderVisible(false);
        }}
        onClose={() => setReminderVisible(false)}
      />
    </View>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.bg,
    },
    centered: {
      flex: 1,
      backgroundColor: c.bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 120,
    },
    hero: {
      paddingTop: 28,
      paddingBottom: 24,
      alignItems: 'center',
    },
    heroLabel: {
      color: c.gray,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.4,
    },
    heroNumber: {
      color: c.ink,
      fontSize: 64,
      fontWeight: '800',
      lineHeight: 64,
      marginTop: 8,
    },
    heroQuote: {
      color: c.muted,
      fontSize: 14,
      fontStyle: 'italic',
      marginTop: 8,
      textAlign: 'center',
    },
    heroError: {
      color: c.destructive,
      fontStyle: 'normal',
    },
    sectionLabel: {
      color: c.gray,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.4,
      marginTop: 28,
      marginBottom: 12,
    },
    emptyCard: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: 20,
      padding: 24,
      alignItems: 'center',
    },
    emptyTitle: {
      marginTop: 10,
      color: c.ink,
      fontSize: 16,
      fontWeight: '700',
    },
    emptyBody: {
      color: c.muted,
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      marginTop: 8,
      marginBottom: 20,
    },
    emptyButton: {
      alignSelf: 'stretch',
    },
  });
