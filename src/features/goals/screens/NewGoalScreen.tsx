import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, radius, useColors } from '../../../shared/theme';
import { useToday } from '../../../shared/hooks/useToday';
import { useGoals } from '../hooks/useGoals';
import { addDays } from '../../../lib/streak';
import { validateTitle } from '../../../lib/validateTitle';
import { formatDayLabel } from '../../../lib/formatDay';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import AppBar from '../../../shared/ui/AppBar';
import Button from '../../../shared/ui/Button';

type Props = NativeStackScreenProps<RootStackParamList, 'NewGoal'>;

const PRESETS: { label: string; days: number }[] = [
  { label: '1 week', days: 7 },
  { label: '30', days: 30 },
  { label: '60', days: 60 },
  { label: '90', days: 90 },
];

export default function NewGoalScreen({ navigation }: Props) {
  const today = useToday();
  const { create } = useGoals();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [title, setTitle] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<number | null>(1);
  const [customText, setCustomText] = useState('');
  const [titleError, setTitleError] = useState('');
  const [durationError, setDurationError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const durationDays = useMemo(() => {
    if (selectedPreset !== null) {
      return PRESETS[selectedPreset].days;
    }
    const trimmed = customText.trim();
    if (trimmed === '') {
      return 0;
    }
    const parsed = Number(trimmed);
    return Number.isInteger(parsed) ? parsed : 0;
  }, [selectedPreset, customText]);

  const note = useMemo(() => {
    if (durationDays < 1 || durationDays > 365) {
      return null;
    }
    return `${durationDays}-day goal · ends ${formatDayLabel(
      addDays(today, durationDays - 1),
    )}`;
  }, [durationDays, today]);

  const handleSave = async () => {
    if (saving) {
      return;
    }
    const trimmedTitle = title.trim();
    const titleValidationError = validateTitle(title);
    if (titleValidationError !== '') {
      setTitleError(titleValidationError);
      return;
    }
    if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) {
      setDurationError('Enter a duration between 1 and 365 days.');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await create({ title: trimmedTitle, durationDays, todayISO: today });
      navigation.goBack();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save your goal. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleTitleChange = (text: string) => {
    setTitle(text);
    if (titleError !== '' && text.trim() !== '') {
      setTitleError('');
    }
  };

  const handlePresetPress = (index: number) => {
    setSelectedPreset(index);
    setCustomText('');
    setDurationError('');
  };

  const handleCustomChange = (text: string) => {
    setCustomText(text);
    setSelectedPreset(null);
    if (durationError !== '') {
      setDurationError('');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppBar title="New Goal" onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.label}>WHAT DO YOU WANT TO STOP?</Text>
        <TextInput
          style={[styles.input, titleError !== '' && styles.inputError]}
          value={title}
          onChangeText={handleTitleChange}
          placeholder="e.g. I will STOP smoking"
          placeholderTextColor={c.placeholder}
          autoCapitalize="sentences"
        />
        {titleError !== '' ? <Text style={styles.error}>{titleError}</Text> : null}
        <Text style={styles.hint}>
          Starts today. Check in every day to keep the chain alive.
        </Text>

        <Text style={styles.label}>DURATION</Text>
        <View style={styles.chipRow}>
          {PRESETS.map((preset, index) => {
            const selected = selectedPreset === index;
            return (
              <Pressable
                key={preset.label}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => handlePresetPress(index)}
                style={[
                  styles.chip,
                  selected && styles.chipSelected,
                ]}
              >
                <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.customRow}>
          <TextInput
            style={[styles.customInput, durationError !== '' && styles.inputError]}
            value={customText}
            onChangeText={handleCustomChange}
            placeholder="Custom"
            placeholderTextColor={c.placeholder}
            keyboardType="number-pad"
            inputMode="numeric"
          />
          <Text style={styles.unit}>days</Text>
        </View>
        {durationError !== '' ? (
          <Text style={styles.error}>{durationError}</Text>
        ) : null}

        {note !== null ? <Text style={styles.note}>{note}</Text> : null}

        <Button
          title={saving ? 'Saving…' : 'Start Goal'}
          icon="flag"
          onPress={handleSave}
          disabled={saving}
          style={styles.submit}
        />
        {saveError !== '' ? <Text style={styles.error}>{saveError}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.bg,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 48,
    },
    label: {
      color: c.gray,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.4,
      marginBottom: 8,
      marginTop: 16,
    },
    input: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radius.card,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 15,
      color: c.ink,
    },
    inputError: {
      borderColor: c.destructive,
    },
    error: {
      color: c.destructive,
      fontSize: 13,
      marginTop: 8,
    },
    hint: {
      color: c.gray,
      fontSize: 13,
      marginTop: 8,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      minHeight: 44,
      paddingHorizontal: 20,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipSelected: {
      backgroundColor: c.ink,
      borderColor: c.ink,
    },
    chipLabel: {
      color: c.ink,
      fontSize: 15,
      fontWeight: '600',
    },
    chipLabelSelected: {
      color: c.onInk,
    },
    customRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 12,
    },
    customInput: {
      flex: 1,
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: radius.card,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 15,
      color: c.ink,
    },
    unit: {
      color: c.ink,
      fontSize: 15,
      marginLeft: 12,
    },
    note: {
      color: c.muted,
      fontSize: 14,
      marginTop: 16,
    },
    submit: {
      marginTop: 32,
    },
  });
