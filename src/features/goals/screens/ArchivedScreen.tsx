import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, radius } from '../../../shared/theme';
import { useGoals } from '../hooks/useGoals';
import { endDate } from '../../../lib/streak';
import { formatShortDate } from '../../../lib/formatDay';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import AppBar from '../../../shared/ui/AppBar';

type Props = NativeStackScreenProps<RootStackParamList, 'Archived'>;

export default function ArchivedScreen({ navigation }: Props) {
  const { archived, loading } = useGoals();

  return (
    <View style={styles.screen}>
      <AppBar title="Archived" onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={colors.ink} />
        </View>
      ) : archived.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="archive-outline" size={32} color={colors.placeholder} />
          <Text style={styles.emptyText}>
            No archived goals yet. Finished and archived goals land here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={archived}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('GoalDetail', {
                  goalId: item.id,
                  readOnly: true,
                })
              }
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.titleRow}>
                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>
                <View
                  style={[
                    styles.badge,
                    item.status === 'done' && styles.badgeDone,
                  ]}
                >
                  <Ionicons
                    name={item.status === 'done' ? 'trophy' : 'archive'}
                    size={11}
                    color={item.status === 'done' ? colors.success : colors.gray}
                  />
                  <Text
                    style={[
                      styles.badgeText,
                      item.status === 'done' && styles.badgeTextDone,
                    ]}
                  >
                    {item.status === 'done' ? 'Completed' : 'Archived'}
                  </Text>
                </View>
              </View>
              <Text style={styles.meta}>
                {formatShortDate(item.started_at)} –{' '}
                {formatShortDate(endDate(item))} · {item.duration_days} days
              </Text>
              <Text style={styles.meta}>
                {item.restarted_count > 0
                  ? `Restarted ${item.restarted_count}×`
                  : 'Never restarted'}
                {item.archived_at !== null
                  ? ` · ${formatShortDate(item.archived_at.slice(0, 10))}`
                  : ''}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 48,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  emptyText: {
    color: colors.gray,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.chipBg,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeDone: {
    backgroundColor: '#E8F3E9',
  },
  badgeText: {
    color: colors.gray,
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextDone: {
    color: colors.success,
  },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.card,
    padding: 16,
    marginBottom: 12,
  },
  title: {
    flex: 1,
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  meta: {
    color: colors.gray,
    fontSize: 12,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.85,
  },
});
