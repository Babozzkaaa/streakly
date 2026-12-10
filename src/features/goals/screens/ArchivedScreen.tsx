import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { formatShortDate } from '../../../lib/formatDay';
import { colors } from '../../../shared/theme';
import type { TrackerApi, TrackerItemType } from '../../../shared/tracker';
import ConfirmModal from '../../../shared/ui/ConfirmModal';
import TrackerPage, { trackerPageStyles as styles } from '../../../shared/ui/TrackerPage';
import TrackerText, { TrackerInput } from '../../../shared/ui/TrackerText';

const filters = ['All', 'Goals & Habits', 'Tasks'] as const;
type ArchiveItem = { id: string; title: string; type: TrackerItemType; date: string; summary: string };

export default function ArchivedScreen({
  tracker,
  onBack,
}: {
  tracker: TrackerApi;
  onBack: () => void;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]>('All');
  const [query, setQuery] = useState('');
  const [removing, setRemoving] = useState<ArchiveItem | null>(null);
  const [message, setMessage] = useState('');
  const archives = getArchives(tracker.state);
  const search = query.trim().toLowerCase();
  const result = archives.filter(
    ({ type, title, summary }) =>
      (filter === 'All' || (filter === 'Tasks' ? type === 'task' : type !== 'task')) &&
      (!search || `${title} ${summary}`.toLowerCase().includes(search)),
  );
  const disabled = tracker.loading || tracker.pending;

  return (
    <TrackerPage
      title="Archive"
      subtitle={`${archives.length} saved records`}
      backLabel="Settings"
      onBack={onBack}
    >
      <View style={local.search}>
        <Feather name="search" size={17} color={colors.muted} />
        <TrackerInput
          accessibilityLabel="Search archived items"
          autoCapitalize="none"
          value={query}
          onChangeText={setQuery}
          placeholder="Search archived goals & tasks..."
          placeholderTextColor={colors.placeholder}
          style={local.searchInput}
        />
        {query ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setQuery('')}
            style={local.clear}
          >
            <Feather name="x" size={16} color={colors.gray} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.row}>
        {filters.map((item) => {
          const selected = item === filter;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setFilter(item)}
              style={[styles.pill, selected && styles.pillSelected]}
            >
              <TrackerText style={[local.filterLabel, selected && local.filterLabelActive]}>
                {item}
              </TrackerText>
            </Pressable>
          );
        })}
      </View>
      {tracker.error ? (
        <TrackerText accessibilityRole="alert" style={styles.error}>
          {tracker.error}
        </TrackerText>
      ) : null}
      {message ? (
        <TrackerText accessibilityLiveRegion="polite" style={styles.body}>
          {message}
        </TrackerText>
      ) : null}
      <View style={local.list}>
        {result.map((item) => (
          <View key={`${item.type}:${item.id}`} style={local.archiveCard}>
            <View style={local.cardHead}>
              <View style={local.cardCopy}>
                <TrackerText style={local.cardTitle}>
                  {item.title}
                </TrackerText>
                <TrackerText style={local.cardMeta}>
                  {item.summary} · {formatShortDate(item.date)}
                </TrackerText>
              </View>
              <TrackerText
                style={[
                  local.type,
                  item.type === 'goal' ? local.goal : item.type === 'habit' ? local.habit : local.task,
                ]}
              >
                {item.type}
              </TrackerText>
            </View>
            <View style={local.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Restore ${item.title}`}
                disabled={disabled}
                onPress={() => {
                  void tracker
                    .restore(item.type, item.id)
                    .then(() => setMessage(`Restored: ${item.title}`))
                    .catch(() => setMessage(''));
                }}
                style={[local.pillBtn, disabled && local.disabled]}
              >
                <Feather name="rotate-ccw" size={15} color={colors.ink} />
                <TrackerText style={local.pillBtnText}>Restore</TrackerText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete ${item.title}`}
                disabled={disabled}
                onPress={() => setRemoving(item)}
                style={[local.pillBtn, local.deleteBtn, disabled && local.disabled]}
              >
                <Feather name="trash" size={15} color={colors.dangerText} />
                <TrackerText style={[local.pillBtnText, local.deleteText]}>Delete</TrackerText>
              </Pressable>
            </View>
          </View>
        ))}
        {result.length === 0 ? (
          <View style={local.emptyCard}>
            <TrackerText style={local.emptyTitle}>
              {archives.length ? 'No matching archive records' : 'Archive is empty'}
            </TrackerText>
            <TrackerText style={local.emptyCopy}>
              {archives.length
                ? `Nothing matched "${query}". Try another keyword or clear search.`
                : 'Completed goals and archived tasks will appear here.'}
            </TrackerText>
          </View>
        ) : null}
      </View>
      <ConfirmModal
        visible={removing !== null}
        title="Delete archived record?"
        body={`"${removing?.title ?? 'This record'}" will be deleted permanently.`}
        confirmLabel="Delete"
        busy={tracker.pending}
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (!removing) return;
          void tracker
            .remove(removing.type, removing.id)
            .then(() => setMessage(`Deleted: ${removing.title}`))
            .catch(() => setMessage(''))
            .finally(() => setRemoving(null));
        }}
      />
    </TrackerPage>
  );
}

const local = StyleSheet.create({
  filterLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  filterLabelActive: { color: colors.ink },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    paddingLeft: 14,
    paddingRight: 8,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    padding: 0,
    color: colors.ink,
    fontSize: 14,
  },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  list: { gap: 10 },
  archiveCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardCopy: { flex: 1, minWidth: 0, gap: 2 },
  cardTitle: { color: colors.ink, fontSize: 15, fontWeight: '600', lineHeight: 19.5 },
  cardMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  pillBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pillBtnText: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  deleteBtn: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
  },
  deleteText: { color: colors.dangerText },
  disabled: { opacity: 0.45 },
  type: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.55,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  goal: { backgroundColor: 'rgba(245, 184, 46, 0.15)', color: colors.amber },
  habit: { backgroundColor: 'rgba(52, 211, 153, 0.14)', color: colors.emerald },
  task: { backgroundColor: colors.surface, color: colors.muted },
  emptyCard: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.outline,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  emptyCopy: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', maxWidth: 260 },
});

function getArchives({ habits, tasks }: TrackerApi['state']): ArchiveItem[] {
  const records: ArchiveItem[] = [];
  for (const habit of habits) {
    if (!habit.archivedAt) continue;
    const done = Object.values(habit.logs).filter((value) => value === 'done').length;
    const target = habit.targetDays ?? 30;
    records.push({
      id: habit.id,
      title: habit.title,
      type: habit.kind,
      date: habit.archivedAt,
      summary:
        habit.kind === 'goal'
          ? `${done} / ${target} days ${done >= target ? 'completed' : 'logged'}`
          : `${done} days logged`,
    });
  }
  for (const task of tasks) {
    if (!task.archivedAt) continue;
    records.push({
      id: task.id,
      title: task.title,
      type: 'task',
      date: task.archivedAt,
      summary: task.completed ? 'Completed task' : 'Archived task',
    });
  }
  return records.sort((left, right) => right.date.localeCompare(left.date));
}
