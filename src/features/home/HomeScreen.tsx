import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import ConfirmModal from '../../shared/ui/ConfirmModal';
import TrackerText, { TrackerInput } from '../../shared/ui/TrackerText';
import { useReorderRows } from '../../shared/hooks/useReorderRows';
import { HabitGlyph } from '../../shared/ui/V8Icons';
import InsightsScreen from '../insights/InsightsScreen';
import HabitsMatrix from './components/HabitsMatrix';
import HabitDetails from './components/HabitDetails';
import {
  ActionButton,
  Empty,
  FieldLabel,
  GoalRow,
  HabitRow,
  MiniButton,
  ProgressLane,
  Section,
  TaskDuePicker,
  TaskRow,
} from './components/HomeParts';
import { colors, trackerPalette } from '../../shared/theme';
import { styles } from './homeStyles';
import type {
  DueBucket,
  HabitDraft,
  LogValue,
  TrackerApi,
  TrackerColor,
  TrackerHabit,
  TrackerIcon,
  TrackerTab,
  TrackerTask,
} from '../../shared/tracker';
import { dueLabel } from '../../lib/trackerDates';
import { todayTaskSummary } from '../../lib/trackerStats';

type Props = {
  tracker: TrackerApi;
  tab: TrackerTab;
  onTabChange: (tab: TrackerTab) => void;
};

type Sheet = 'habit' | 'task' | 'detail' | 'restart' | null;
type TaskFilter = 'All' | 'Pending' | 'Completed';

const COLORS: TrackerColor[] = ['amber', 'emerald', 'coral', 'sky', 'rose', 'teal'];
const ICONS: TrackerIcon[] = ['target', 'sun', 'book', 'dumbbell', 'droplet', 'shield'];
const DUES: DueBucket[] = ['Today', 'Tomorrow', 'This week'];

export default function HomeScreen({ tracker, tab, onTabChange }: Props) {
  const { state } = tracker;
  const { width } = useWindowDimensions();
  const horizontal = Math.min(18, Math.max(12, Math.round(width * 0.04)));
  const [sheet, setSheet] = useState<Sheet>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('All');
  const [range, setRange] = useState<7 | 30>(7);
  const [matrixMode, setMatrixMode] = useState<7 | 30>(7);
  const [reordering, setReordering] = useState(false);
  const [habitDraft, setHabitDraft] = useState<HabitDraft>({
    title: '',
    kind: 'habit',
    color: 'emerald',
    icon: 'sun',
    targetDays: 30,
  });
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState<DueBucket | undefined>('Today');
  const [quickHabit, setQuickHabit] = useState('');
  const [quickTask, setQuickTask] = useState('');
  const [quickDueIndex, setQuickDueIndex] = useState(0);
  const [lastArchived, setLastArchived] = useState<{
    type: 'habit' | 'goal' | 'task';
    id: string;
    title: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<{ message: string } | null>(null);
  const [working, setWorking] = useState(false);
  const [actionError, setActionError] = useState('');
  const [formError, setFormError] = useState('');
  const [targetInput, setTargetInput] = useState('30');
  const [confirmation, setConfirmation] = useState<{
    title: string;
    body: string;
    label: string;
    action: () => Promise<void>;
  } | null>(null);

  const running = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef<Partial<Record<TrackerTab, number>>>({});
  const goalRows = useReorderRows();
  const habitRows = useReorderRows();
  const taskRows = useReorderRows();

  useEffect(() => {
    if (!lastArchived) return;
    const timeout = setTimeout(() => setLastArchived(null), 8000);
    return () => clearTimeout(timeout);
  }, [lastArchived]);

  useEffect(() => {
    if (!feedback) return;
    const timeout = setTimeout(() => setFeedback(null), 2300);
    return () => clearTimeout(timeout);
  }, [feedback]);

  const activeHabits = useMemo(() => state.habits.filter((h) => !h.archivedAt), [state.habits]);
  const activeGoals = useMemo(() => activeHabits.filter((h) => h.kind === 'goal'), [activeHabits]);
  const dailyHabits = useMemo(() => activeHabits.filter((h) => h.kind === 'habit'), [activeHabits]);
  const activeTasks = useMemo(() => state.tasks.filter((t) => !t.archivedAt), [state.tasks]);
  const habit = activeHabits.find((item) => item.id === selectedId);
  const selectedTask = activeTasks.find((item) => item.id === selectedId);
  const { total: todayTaskTotal, done: todayDoneTasks, visible: todayTasks } = todayTaskSummary(
    activeTasks,
    tracker.today,
    state.hideCompletedTodayTasks,
  );
  const todayDoneHabits = activeHabits.filter((item) => item.logs[tracker.today] === 'done').length;
  const totalToday = activeHabits.length + todayTaskTotal;
  const leftToday = totalToday - todayDoneHabits - todayDoneTasks;
  const visibleTasks = activeTasks.filter(
    (item) => taskFilter === 'All' || (taskFilter === 'Pending' ? !item.completed : item.completed),
  );

  const run = async (action: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setWorking(true);
    setActionError('');
    try {
      await action();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not save. Please try again.');
    } finally {
      running.current = false;
      setWorking(false);
    }
  };

  const openHabitEditor = (item?: TrackerHabit, kind: 'habit' | 'goal' = 'habit') => {
    setSelectedId(item?.id ?? null);
    setHabitDraft(
      item
        ? {
            title: item.title,
            kind: item.kind,
            color: item.color,
            icon: item.icon,
            targetDays: item.targetDays,
          }
        : {
            title: '',
            kind,
            color: kind === 'goal' ? 'amber' : 'emerald',
            icon: kind === 'goal' ? 'target' : 'sun',
            targetDays: kind === 'goal' ? 30 : null,
          },
    );
    setTargetInput(String(item?.targetDays ?? 30));
    setFormError('');
    setSheet('habit');
  };

  const openTaskEditor = (item?: (typeof state.tasks)[number]) => {
    setSelectedId(item?.id ?? null);
    setTaskTitle(item?.title ?? '');
    setTaskDue(item ? undefined : 'Today');
    setFormError('');
    setSheet('task');
  };

  const dismissSheet = () => {
    if (running.current) return;
    setSheet(sheet === 'restart' || (sheet === 'habit' && selectedId) ? 'detail' : null);
  };

  const saveHabit = () => {
    const title = habitDraft.title.trim();
    if (!title) return setFormError('Please enter a habit or goal name.');
    const unchangedLegacyGoal = Boolean(
      selectedId && habit && habit.kind === 'goal' && habit.targetDays === habitDraft.targetDays,
    );
    if (
      habitDraft.kind === 'goal' &&
      !unchangedLegacyGoal &&
      (!Number.isInteger(habitDraft.targetDays) ||
        !habitDraft.targetDays ||
        habitDraft.targetDays < 7 ||
        habitDraft.targetDays > 365)
    )
      return setFormError('Enter a duration between 7 and 365 days.');
    void run(async () => {
      await tracker.saveHabit(
        {
          ...habitDraft,
          title,
          targetDays: habitDraft.kind === 'goal' ? habitDraft.targetDays : null,
        },
        selectedId ?? undefined,
      );
      setSheet(selectedId ? 'detail' : null);
    });
  };

  const saveTask = () => {
    const title = taskTitle.trim();
    if (!title) return setFormError('Enter a task name.');
    void run(async () => {
      await tracker.saveTask({ title, due: taskDue }, selectedId ?? undefined);
      setSheet(null);
    });
  };

  const saveQuickHabit = () => {
    const title = quickHabit.trim();
    if (!title) {
      openHabitEditor(undefined, 'habit');
      return;
    }
    const allIcons: TrackerIcon[] = ['target', 'sun', 'book', 'dumbbell', 'droplet', 'shield', 'pen'];
    void run(async () => {
      await tracker.saveHabit({
        title,
        kind: 'habit',
        color: COLORS[activeHabits.length % COLORS.length],
        icon: allIcons[(activeHabits.length + 1) % allIcons.length],
        targetDays: null,
      });
      setQuickHabit('');
    });
  };

  const saveQuickTask = () => {
    const title = quickTask.trim();
    if (!title) return setActionError('Enter a task title first.');
    void run(async () => {
      await tracker.saveTask({ title, due: DUES[quickDueIndex] });
      setQuickTask('');
    });
  };

  const toggleLog = (item: TrackerHabit, date: string, value: LogValue) =>
    run(async () => {
      const undo = item.logs[date] === value;
      await tracker.toggleLog(item.id, date, value);
      const message = value === 'done'
        ? (undo ? `Unchecked ${item.title}` : `Checked in: ${item.title}`)
        : (undo ? `Removed slip for ${item.title}` : `Slip logged for ${item.title}`);
      setFeedback({ message });
    });

  const toggleTask = (item: TrackerTask) =>
    run(async () => {
      await tracker.toggleTask(item.id);
      setFeedback({ message: `${item.completed ? 'Reopened' : 'Completed'}: ${item.title}` });
    });

  const archiveItem = (type: 'habit' | 'goal' | 'task', id: string, title: string) => {
    setSheet(null);
    void run(async () => {
      await tracker.archive(type, id);
      setFeedback(null);
      setLastArchived({ type, id, title });
    });
  };

  const deleteItem = (type: 'habit' | 'goal' | 'task', id: string, title: string) =>
    setConfirmation({
      title: 'Delete task permanently?',
      body: `"${title}" will be permanently removed.`,
      label: 'Delete',
      action: () => tracker.remove(type, id),
    });

  const openDetail = (id: string) => {
    setActionError('');
    setSelectedId(id);
    setSheet('detail');
  };

  const restartGoal = (item: TrackerHabit) => {
    void run(async () => {
      const nextId = await tracker.restartGoal(item.id);
      setSelectedId(nextId);
      setSheet('detail');
      setFeedback({ message: `Restarted: ${item.title}` });
    });
  };

  const reorderTo = (type: 'habit' | 'task', id: string, targetId: string, ids: string[]) =>
    run(() => tracker.moveTo(type, id, targetId, ids));

  const toast = feedback ? (
    <View pointerEvents="none" style={[styles.toastPill, styles.feedbackToast]}>
      <TrackerText aria-live="polite" accessibilityLiveRegion="polite" numberOfLines={2} style={[styles.undoMessage, styles.feedbackMessage]}>
        {feedback.message}
      </TrackerText>
    </View>
  ) : null;

  if (tracker.loading)
    return (
      <View style={styles.screen}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.sky} />
          <TrackerText style={styles.muted}>Loading your tracker…</TrackerText>
        </View>
      </View>
    );

  return (
    <View style={styles.screen}>
      {tracker.error || actionError ? (
        <View style={styles.errorRow}>
          <TrackerText accessibilityRole="alert" style={[styles.error, styles.flex]}>
            {actionError || tracker.error}
          </TrackerText>
          {tracker.error ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setActionError('');
                void tracker.refresh().catch(() => {});
              }}
              style={styles.sectionAction}
            >
              <TrackerText style={styles.actionText}>Retry</TrackerText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <ScrollView
        key={tab}
        ref={scroll}
        scrollEnabled={!reordering}
        showsVerticalScrollIndicator={false}
        onLayout={() => scroll.current?.scrollTo({ y: offsets.current[tab] ?? 0, animated: false })}
        onScroll={({ nativeEvent }) => {
          offsets.current[tab] = nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
        style={styles.main}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontal }]}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'today' && (
          <>
            <View style={styles.progressCard}>
              <View style={styles.progressHead}>
                <TrackerText face="display" style={styles.todayTitle}>Today’s progress</TrackerText>
                <TrackerText style={styles.progressStatus}>
                  {totalToday === 0
                    ? 'Nothing scheduled'
                    : leftToday === 0
                      ? 'All done'
                      : `${leftToday} left`}
                </TrackerText>
              </View>
              <ProgressLane label="Habits" done={todayDoneHabits} total={activeHabits.length} />
              <ProgressLane label="Tasks" done={todayDoneTasks} total={todayTaskTotal} />
            </View>

            <View style={styles.sectionGroup}>
              <Section
                title="Active goals"
                action="New Goal"
                actionIcon="plus-circle"
                onAction={() => openHabitEditor(undefined, 'goal')}
              />
              {activeGoals.length ? (
                <View style={styles.taskList}>
                  {activeGoals.map((item) => (
                    <GoalRow
                      key={item.id}
                      item={item}
                      today={tracker.today}
                      onOpen={() => openDetail(item.id)}
                      onDone={() => toggleLog(item, tracker.today, 'done')}
                      onSlip={() => toggleLog(item, tracker.today, 'slip')}
                      register={goalRows.register}
                      getRows={goalRows.getRows}
                      onMoveTo={(id, targetId) => reorderTo('habit', id, targetId, activeGoals.map(({ id }) => id))}
                      onDragStateChange={setReordering}
                    />
                  ))}
                </View>
              ) : (
                <Empty
                  title="No active timed goals"
                  body="Start a challenge like Winter Arc or track daily habits below."
                />
              )}
            </View>

            <View style={styles.sectionGroup}>
              <Section title="Daily habits" action="View calendar" onAction={() => onTabChange('habits')} />
              {dailyHabits.length ? (
                <View style={styles.habitList}>
                  {dailyHabits.map((item, idx) => (
                    <HabitRow
                      key={item.id}
                      item={item}
                      today={tracker.today}
                      divided={idx > 0}
                      onOpen={() => openDetail(item.id)}
                      onToggle={() => toggleLog(item, tracker.today, 'done')}
                      register={habitRows.register}
                      getRows={habitRows.getRows}
                      onMoveTo={(id, targetId) => reorderTo('habit', id, targetId, dailyHabits.map(({ id }) => id))}
                      onDragStateChange={setReordering}
                    />
                  ))}
                </View>
              ) : (
                <TrackerText style={styles.muted}>No daily habits yet. Add one in the Habits tab.</TrackerText>
              )}
            </View>

            <View style={styles.sectionGroup}>
              <Section title="Tasks due today" action="All Tasks" onAction={() => onTabChange('tasks')} />
              {todayTasks.length ? (
                <View style={styles.taskList}>
                  {todayTasks.map((item) => (
                    <TaskRow
                      key={item.id}
                      item={item}
                      today={tracker.today}
                      ids={todayTasks.map((t) => t.id)}
                      onToggle={() => toggleTask(item)}
                      onEdit={() => openTaskEditor(item)}
                      register={taskRows.register}
                      getRows={taskRows.getRows}
                      onMoveTo={(id, targetId) => reorderTo('task', id, targetId, todayTasks.map(({ id }) => id))}
                      onDragStateChange={setReordering}
                    />
                  ))}
                </View>
              ) : todayTaskTotal ? (
                <Empty title="All tasks done" body="View or reopen completed tasks in the Tasks tab." />
              ) : (
                <Empty
                  title="No tasks due today"
                  body="Add a task in the Tasks tab whenever something needs focus today."
                />
              )}
            </View>
          </>
        )}
        {tab === 'habits' && (
          <>
            <View style={styles.rowBetween}>
              <View style={styles.matrixHeading}>
                <TrackerText face="display" style={styles.sectionTitle}>Habit Matrix</TrackerText>
                <TrackerText style={styles.muted}>{activeHabits.length} active</TrackerText>
              </View>
              <View accessibilityRole="tablist" accessibilityLabel="Matrix time range" style={styles.matrixSegments}>
                {([7, 30] as const).map((days) => (
                  <Pressable
                    key={days}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: matrixMode === days }}
                    onPress={() => setMatrixMode(days)}
                    style={[styles.matrixSegment, matrixMode === days && styles.editorSegmentActive]}
                  >
                    <TrackerText style={[styles.editorSegmentText, matrixMode === days && styles.editorSegmentTextActive]}>
                      {days === 7 ? 'Week' : 'Month'}
                    </TrackerText>
                  </Pressable>
                ))}
              </View>
            </View>
            {!activeHabits.length ? (
              <Empty
                title="No active habits yet"
                body="Type a habit below or tap + Goal to start tracking streaks."
              />
            ) : (
              <HabitsMatrix
                habits={activeHabits}
                today={tracker.today}
                days={matrixMode}
                onOpen={openDetail}
                onToggle={(item, date) => void toggleLog(item, date, 'done')}
                onMove={(id, targetId, ids) => reorderTo('habit', id, targetId, ids)}
                onDragStateChange={setReordering}
              />
            )}
          </>
        )}
        {tab === 'tasks' && (
          <>
            <View style={styles.taskHeader}>
              <TrackerText face="display" style={styles.sectionTitle}>Tasks</TrackerText>
              <TrackerText style={styles.taskSummaryText}>
                {activeTasks.filter((item) => !item.completed).length} pending
                {' · '}{activeTasks.filter((item) => item.completed).length} completed
              </TrackerText>
            </View>
            <View accessibilityRole="tablist" accessibilityLabel="Filter tasks" style={styles.filterRow}>
              {(['All', 'Pending', 'Completed'] as TaskFilter[]).map((filter) => (
                <Pressable
                  key={filter}
                  accessibilityRole="tab"
                  accessibilityLabel={filter}
                  accessibilityState={{ selected: taskFilter === filter }}
                  onPress={() => setTaskFilter(filter)}
                  style={[styles.filter, taskFilter === filter && styles.filterActive]}
                >
                  <TrackerText style={[styles.filterText, taskFilter === filter && styles.filterTextActive]}>
                    {filter}
                  </TrackerText>
                  <TrackerText style={[styles.filterCount, taskFilter === filter && styles.filterCountActive]}>
                    {filter === 'All'
                      ? activeTasks.length
                      : filter === 'Pending'
                        ? activeTasks.filter((t) => !t.completed).length
                        : activeTasks.filter((t) => t.completed).length}
                  </TrackerText>
                </Pressable>
              ))}
            </View>
            {visibleTasks.length ? (
              <View style={styles.taskList}>
                {visibleTasks.map((item) => (
                  <TaskRow
                    key={item.id}
                    item={item}
                    today={tracker.today}
                    ids={visibleTasks.map((t) => t.id)}
                    onToggle={() => toggleTask(item)}
                    onEdit={() => openTaskEditor(item)}
                    register={taskRows.register}
                    getRows={taskRows.getRows}
                    onMoveTo={(id, targetId) => reorderTo('task', id, targetId, visibleTasks.map(({ id }) => id))}
                    onDragStateChange={setReordering}
                    onArchive={() => archiveItem('task', item.id, item.title)}
                    onDelete={() => deleteItem('task', item.id, item.title)}
                  />
                ))}
              </View>
            ) : (
              <Empty
                title={taskFilter === 'All' ? 'No tasks' : `No ${taskFilter.toLowerCase()} tasks`}
                body="Add a task below using the quick bar, or switch filters to review completed work."
              />
            )}
          </>
        )}
        {tab === 'insights' && (
          <InsightsScreen
            habits={activeHabits}
            today={tracker.today}
            range={range}
            setRange={setRange}
            onOpen={openDetail}
            onGoHabits={() => onTabChange('habits')}
            onMoveTo={(id, targetId, ids) => reorderTo('habit', id, targetId, ids)}
            onDragStateChange={setReordering}
          />
        )}
      </ScrollView>

      {tab === 'habits' ? (
        <View style={styles.quickBar}>
          <TrackerInput
            accessibilityLabel="Add new habit"
            value={quickHabit}
            onChangeText={setQuickHabit}
            onSubmitEditing={saveQuickHabit}
            returnKeyType="done"
            maxLength={64}
            placeholder="Add new habit..."
            placeholderTextColor={colors.gray}
            style={styles.quickInput}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create timed goal"
            onPress={() => openHabitEditor(undefined, 'goal')}
            style={styles.quickChip}
          >
            <TrackerText style={styles.quickChipText}>+ Goal</TrackerText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save new habit"
            onPress={saveQuickHabit}
            style={styles.quickAdd}
          >
            <Feather name="plus" size={20} color={colors.inverse} />
          </Pressable>
        </View>
      ) : null}

      {tab === 'tasks' ? (
        <View style={styles.quickBar}>
          <TrackerInput
            accessibilityLabel="Add new task"
            value={quickTask}
            onChangeText={setQuickTask}
            onSubmitEditing={saveQuickTask}
            returnKeyType="done"
            maxLength={80}
            placeholder="Add new task..."
            placeholderTextColor={colors.gray}
            style={styles.quickInput}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change due timing"
            onPress={() => setQuickDueIndex((quickDueIndex + 1) % DUES.length)}
            style={styles.quickChip}
          >
            <TrackerText style={styles.quickChipText}>{DUES[quickDueIndex]}</TrackerText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save new task"
            onPress={saveQuickTask}
            style={styles.quickAdd}
          >
            <Feather name="plus" size={20} color={colors.inverse} />
          </Pressable>
        </View>
      ) : null}

      {!sheet ? toast : null}
      {lastArchived && !feedback ? (
        <View style={[styles.toastPill, styles.undoToast, (tab === 'habits' || tab === 'tasks') && styles.undoToastWithBar]}>
          <TrackerText numberOfLines={1} style={styles.undoMessage}>
            Archived: {lastArchived.title}
          </TrackerText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Undo archive"
            style={styles.undoBtn}
            onPress={() => {
              const item = lastArchived;
              void run(async () => {
                await tracker.restore(item.type, item.id);
                setLastArchived(null);
              });
            }}
          >
            <TrackerText style={styles.undoText}>Undo</TrackerText>
          </Pressable>
        </View>
      ) : null}

      <Modal
        visible={sheet !== null}
        transparent
        animationType="slide"
        onRequestClose={dismissSheet}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={dismissSheet} />
          <View style={styles.sheet}>
            {sheet !== 'detail' ? (
              <View style={styles.rowBetween}>
                <TrackerText accessibilityRole="header" face="display" style={styles.sheetTitle}>
                  {sheet === 'restart' ? 'Restart this goal?' : sheet === 'habit'
                    ? `${selectedId ? 'Edit' : 'New'} ${habitDraft.kind === 'goal' ? 'Timed Goal' : 'Daily Habit'}`
                    : selectedId ? 'Edit task' : 'New task'}
                </TrackerText>
                <MiniButton label="Close" icon="x" onPress={dismissSheet} />
              </View>
            ) : null}
            {sheet === 'habit' && (
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.sheetContent}
              >
                <View style={styles.formField}>
                  <FieldLabel>Name *</FieldLabel>
                  <TrackerInput
                    accessibilityLabel="Habit name"
                    value={habitDraft.title}
                    onChangeText={(title) => {
                      setHabitDraft({ ...habitDraft, title: title.slice(0, 64) });
                      setFormError('');
                    }}
                    maxLength={64}
                    placeholder="e.g. Winter Arc or Read 10 pages"
                    placeholderTextColor={colors.gray}
                    style={styles.input}
                  />
                  {formError && !habitDraft.title.trim() ? (
                    <TrackerText accessibilityRole="alert" style={styles.error}>
                      {formError}
                    </TrackerText>
                  ) : null}
                </View>

                <View style={styles.formField}>
                  <FieldLabel>Tracking Mode</FieldLabel>
                  <View style={styles.editorSegments}>
                    {(['habit', 'goal'] as const).map((kind) => (
                      <Pressable
                        key={kind}
                        accessibilityRole="button"
                        accessibilityState={{ selected: habitDraft.kind === kind }}
                        onPress={() => {
                          const defaults = !selectedId
                            ? kind === 'goal'
                              ? { color: 'amber' as const, icon: 'target' as const }
                              : { color: 'emerald' as const, icon: 'sun' as const }
                            : {};
                          setHabitDraft({
                            ...habitDraft,
                            kind,
                            targetDays: habitDraft.targetDays ?? 30,
                            ...defaults,
                          });
                        }}
                        style={[styles.editorSegment, habitDraft.kind === kind && styles.editorSegmentActive]}
                      >
                        <TrackerText style={[styles.editorSegmentText, habitDraft.kind === kind && styles.editorSegmentTextActive]}>
                          {kind === 'habit' ? 'Daily Habit' : 'Timed Goal'}
                        </TrackerText>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {habitDraft.kind === 'goal' ? (
                  <View style={styles.formField}>
                    <FieldLabel>Target Duration (days) *</FieldLabel>
                    <TrackerInput
                      accessibilityLabel="Target duration in days"
                      keyboardType="number-pad"
                      value={targetInput}
                      onChangeText={(value) => {
                        setTargetInput(value);
                        setHabitDraft({
                          ...habitDraft,
                          targetDays: Number(value),
                        });
                        setFormError('');
                      }}
                      style={styles.input}
                    />
                    {formError && habitDraft.title.trim() ? (
                      <TrackerText accessibilityRole="alert" style={styles.error}>
                        {formError}
                      </TrackerText>
                    ) : null}
                  </View>
                ) : null}

                <View style={styles.formField}>
                  <FieldLabel>Accent Color</FieldLabel>
                  <View style={styles.pickerRow}>
                    {COLORS.map((color) => (
                      <Pressable
                        key={color}
                        accessibilityRole="button"
                        accessibilityLabel={`${color} color`}
                        accessibilityState={{
                          selected: color === habitDraft.color,
                        }}
                        hitSlop={5}
                        onPress={() => setHabitDraft({ ...habitDraft, color })}
                        style={[
                          styles.swatch,
                          color === habitDraft.color && styles.swatchSelected,
                        ]}
                      >
                        <View style={[styles.swatchDot, { backgroundColor: trackerPalette[color] }]} />
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.formField}>
                  <FieldLabel>Icon</FieldLabel>
                  <View style={styles.pickerRow}>
                    {ICONS.map((icon) => (
                      <Pressable
                        key={icon}
                        accessibilityRole="button"
                        accessibilityLabel={`${icon} icon`}
                        accessibilityState={{
                          selected: icon === habitDraft.icon,
                        }}
                        hitSlop={3}
                        onPress={() => setHabitDraft({ ...habitDraft, icon })}
                        style={[styles.iconChoice, icon === habitDraft.icon && styles.iconChoiceSelected]}
                      >
                        <HabitGlyph
                          icon={icon}
                          size={18}
                          color={icon === habitDraft.icon ? colors.ink : colors.muted}
                        />
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.sheetFooter}>
                  <ActionButton label="Cancel" onPress={dismissSheet} secondary style={styles.footerAction} />
                  <ActionButton label="Save" onPress={saveHabit} style={styles.footerAction} />
                </View>
              </ScrollView>
            )}
            {sheet === 'task' && (
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent}>
                <View style={styles.formField}>
                  <FieldLabel>Task name</FieldLabel>
                  <TrackerInput
                    accessibilityLabel="Task name"
                    value={taskTitle}
                    onChangeText={(value) => {
                      setTaskTitle(value.slice(0, 80));
                      setFormError('');
                    }}
                    maxLength={80}
                    placeholder="What needs doing?"
                    placeholderTextColor={colors.gray}
                    style={styles.input}
                  />
                  {formError ? (
                    <TrackerText accessibilityRole="alert" style={styles.error}>
                      {formError}
                    </TrackerText>
                  ) : null}
                </View>
                <View style={styles.formField}>
                  <FieldLabel>Due</FieldLabel>
                  <TaskDuePicker
                    options={DUES}
                    value={taskDue ?? (selectedTask ? dueLabel(selectedTask.dueDate, tracker.today) : 'Today')}
                    onChange={setTaskDue}
                  />
                </View>
                <View style={styles.sheetFooter}>
                  <ActionButton label="Cancel" onPress={dismissSheet} secondary style={styles.footerAction} />
                  <ActionButton label="Save changes" onPress={saveTask} style={styles.footerAction} />
                </View>
              </ScrollView>
            )}
            {sheet === 'restart' && habit?.kind === 'goal' ? (
              <>
                <TrackerText style={styles.bodyText}>
                  Start a new {habit.targetDays}-day attempt today. This attempt and its check-ins will move to Archive.
                </TrackerText>
                {actionError ? (
                  <TrackerText accessibilityRole="alert" style={styles.error}>{actionError}</TrackerText>
                ) : null}
                <View style={styles.sheetFooter}>
                  <ActionButton label="Cancel" onPress={dismissSheet} secondary style={styles.footerAction} />
                  <ActionButton label={working ? 'Restarting…' : 'Restart'} onPress={() => restartGoal(habit)} style={styles.footerAction} />
                </View>
              </>
            ) : null}
            {sheet === 'detail' &&
              (habit ? (
                <ScrollView keyboardShouldPersistTaps="handled">
                  <HabitDetails
                    habit={habit}
                    today={tracker.today}
                    onLog={(value) => toggleLog(habit, tracker.today, value)}
                    error={actionError}
                    onClose={dismissSheet}
                    onEdit={() => openHabitEditor(habit)}
                    onArchive={() => archiveItem(habit.kind, habit.id, habit.title)}
                    onRestart={habit.kind === 'goal' ? () => {
                      setActionError('');
                      setSheet('restart');
                    } : undefined}
                  />
                </ScrollView>
              ) : (
                <TrackerText style={styles.muted}>This item is no longer available.</TrackerText>
              ))}
          </View>
          {sheet === 'detail' ? toast : null}
        </KeyboardAvoidingView>
      </Modal>
      <ConfirmModal
        visible={confirmation !== null}
        title={confirmation?.title ?? ''}
        body={confirmation?.body ?? ''}
        confirmLabel={confirmation?.label ?? 'Confirm'}
        busy={working}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          const action = confirmation?.action;
          setConfirmation(null);
          if (action) void run(action);
        }}
      />
    </View>
  );
}
