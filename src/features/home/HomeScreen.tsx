import React, { useCallback, useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { colors } from '../../shared/theme';
import { useToday } from '../../shared/hooks/useToday';
import { useGoals } from '../goals/hooks/useGoals';
import { useCheckins } from '../checkins/hooks/useCheckins';
import { daysLeft } from '../../lib/streak';
import { formatDayLabel } from '../../lib/formatDay';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import BrandHeader from './components/BrandHeader';
import Fab from './components/Fab';
import GoalCard from './components/GoalCard';
import Button from '../../shared/ui/Button';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const today = useToday();
  const { goals, archivedCount, loading, autoStatus } = useGoals();
  const { checkIn: doCheckIn, getDates, loadAllDates } = useCheckins();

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
        <ActivityIndicator color={colors.ink} />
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
          onOpenArchived={() => navigation.navigate('Archived')}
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
        </View>

        <Text style={styles.sectionLabel}>ACTIVE GOALS</Text>

        {goals.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="flag-outline" size={30} color={colors.placeholder} />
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
              daysLeft={daysLeft(goal, today)}
              doneToday={getDates(goal.id).includes(today)}
              onCheckIn={() => handleCheckIn(goal.id)}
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  centered: {
    flex: 1,
    backgroundColor: colors.bg,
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
    color: colors.gray,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  heroNumber: {
    color: colors.ink,
    fontSize: 64,
    fontWeight: '800',
    lineHeight: 64,
    marginTop: 8,
  },
  heroQuote: {
    color: colors.muted,
    fontSize: 14,
    fontStyle: 'italic',
    marginTop: 8,
    textAlign: 'center',
  },
  sectionLabel: {
    color: colors.gray,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: 28,
    marginBottom: 12,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    marginTop: 10,
    color: colors.ink,
    fontSize: 16,
    fontWeight: '700',
  },
  emptyBody: {
    color: colors.muted,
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
