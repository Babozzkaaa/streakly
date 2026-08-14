import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, radius } from '../../../shared/theme';
import type { Goal } from '../../../shared/types';
import { useToday } from '../../../shared/hooks/useToday';
import { useGoals } from '../hooks/useGoals';
import { useCheckins } from '../../checkins/hooks/useCheckins';
import { addDays, calcStreak, daysLeft, endDate } from '../../../lib/streak';
import { formatDayLabel } from '../../../lib/formatDay';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import AppBar from '../../../shared/ui/AppBar';
import Pill from '../../../shared/ui/Pill';
import StatCard from '../../../shared/ui/StatCard';
import ConfirmModal from '../../../shared/ui/ConfirmModal';
import Button from '../../../shared/ui/Button';

type Props = NativeStackScreenProps<RootStackParamList, 'GoalDetail'>;

const GAP = 7;
const CELL = 20;
const CONTENT_PADDING = 20;

function Circle({ filled, isStar }: { filled: boolean; isStar: boolean }) {
  return (
    <View style={[styles.circle, filled && styles.circleFilled]}>
      {isStar ? (
        <Text style={[styles.star, filled && styles.starFilled]}>★</Text>
      ) : null}
    </View>
  );
}

const CircleItem = React.memo(Circle);

export default function GoalDetailScreen({ route, navigation }: Props) {
  const { goalId, readOnly } = route.params;
  const today = useToday();
  const { fetchOne, archive, restart } = useGoals();
  const { getDates } = useCheckins();
  const [goal, setGoal] = useState<Goal | null>(null);
  const [restartVisible, setRestartVisible] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [archiveVisible, setArchiveVisible] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      const result = await fetchOne(goalId);
      if (mounted) {
        if (result === null) {
          setNotFound(true);
        } else {
          setGoal(result);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [goalId, fetchOne]);

  const checkinDates = useMemo(
    () => getDates(goalId),
    [getDates, goalId],
  );

  const filledSet = useMemo(() => new Set(checkinDates), [checkinDates]);

  const daysLeftValue = useMemo(() => {
    if (goal === null) {
      return 0;
    }
    return daysLeft(goal, today);
  }, [goal, today]);

  const gridCells = useMemo(() => {
    if (goal === null) {
      return [];
    }
    return Array.from({ length: goal.duration_days }, (_, index) => index);
  }, [goal]);

  const streak = useMemo(
    () => calcStreak(filledSet, today),
    [filledSet, today],
  );

  const handleRestartConfirm = async () => {
    if (restarting) {
      return;
    }
    setRestarting(true);
    try {
      await restart(goalId, today);
      navigation.goBack();
    } finally {
      setRestarting(false);
    }
  };

  const handleArchiveConfirm = async () => {
    if (archiving) {
      return;
    }
    setArchiving(true);
    try {
      await archive(goalId);
      navigation.goBack();
    } finally {
      setArchiving(false);
    }
  };

  if (notFound) {
    return (
      <View style={styles.screen}>
        <AppBar title="Your Goal" onBack={() => navigation.goBack()} />
        <View style={styles.centered}>
          <Text style={styles.notFoundText}>This goal is no longer active.</Text>
          <Button
            title="Back to Home"
            variant="secondary"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          />
        </View>
      </View>
    );
  }

  if (goal === null) {
    return (
      <View style={styles.screen}>
        <AppBar title="Your Goal" onBack={() => navigation.goBack()} />
        <View style={styles.centered}>
          <ActivityIndicator color={colors.ink} />
        </View>
      </View>
    );
  }

  const daysLabel =
    daysLeftValue <= 0
      ? 'Finished'
      : daysLeftValue === 1
        ? '1 day left'
        : `${daysLeftValue} days left`;
  const restartedValue =
    goal.restarted_count > 0 ? `${goal.restarted_count}×` : 'Never';

  return (
    <View style={styles.screen}>
      <AppBar title="Your Goal" onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.metaHeader}>
          <Pill label={daysLabel} />
          {streak > 0 ? (
            <Text style={styles.streak}>
              {streak} day{streak === 1 ? '' : 's'} streak
            </Text>
          ) : null}
        </View>
        <Text style={styles.title}>{goal.title}</Text>

        <View style={styles.grid}>
          {gridCells.map((index) => (
            <CircleItem
              key={index}
              filled={filledSet.has(addDays(goal.started_at, index))}
              isStar={index === goal.duration_days - 1}
            />
          ))}
        </View>

        <View style={styles.metaCard}>
          <StatCard label="Started on" value={formatDayLabel(goal.started_at)} />
          <View style={styles.divider} />
          <StatCard label="Ending on" value={formatDayLabel(endDate(goal))} />
          <View style={styles.divider} />
          <StatCard label="Restarted" value={restartedValue} />
        </View>

        <View style={styles.callout}>
          <Text style={styles.calloutText}>
            Broken the streak? It’s okay — start over from RIGHT NOW.
          </Text>
        </View>

        {!readOnly ? (
          <View style={styles.footer}>
            <Button
              title="Restart"
              icon="refresh"
              onPress={() => setRestartVisible(true)}
              disabled={restarting}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => setArchiveVisible(true)}
              disabled={archiving}
              hitSlop={8}
              style={({ pressed }) => [
                styles.archiveLink,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="archive-outline"
                size={17}
                color={colors.destructive}
              />
              <Text style={styles.archiveText}>Archive</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      <ConfirmModal
        visible={restartVisible}
        title="Restart this goal?"
        body={`Current progress will be archived and a fresh ${goal.duration_days}-day goal starts today. Your history stays saved.`}
        confirmLabel="Restart"
        busy={restarting}
        onCancel={() => setRestartVisible(false)}
        onConfirm={handleRestartConfirm}
      />

      <ConfirmModal
        visible={archiveVisible}
        title="Archive this goal?"
        body="This goal will be hidden from your home screen. Your history stays saved."
        confirmLabel="Archive"
        busy={archiving}
        onCancel={() => setArchiveVisible(false)}
        onConfirm={handleArchiveConfirm}
      />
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  notFoundText: {
    color: colors.ink,
    fontSize: 15,
    marginBottom: 20,
    textAlign: 'center',
  },
  backButton: {
    alignSelf: 'stretch',
  },
  content: {
    paddingHorizontal: CONTENT_PADDING,
    paddingBottom: 48,
  },
  metaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  streak: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  title: {
    color: colors.ink,
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 32,
    marginTop: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    marginTop: 20,
  },
  circle: {
    width: CELL,
    height: CELL,
    borderRadius: CELL / 2,
    borderWidth: 1.5,
    borderColor: colors.placeholder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleFilled: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  star: {
    color: colors.placeholder,
    fontSize: 12,
    lineHeight: 14,
  },
  starFilled: {
    color: colors.white,
  },
  metaCard: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.card,
    paddingHorizontal: 16,
    marginTop: 20,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  callout: {
    backgroundColor: colors.chipBg,
    borderRadius: radius.card,
    padding: 16,
    marginTop: 16,
  },
  calloutText: {
    color: colors.muted,
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  footer: {
    marginTop: 24,
  },
  archiveLink: {
    minHeight: 44,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  archiveText: {
    color: colors.destructive,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
