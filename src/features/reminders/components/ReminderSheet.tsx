import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Colors, radius, useColors } from '../../../shared/theme';
import Button from '../../../shared/ui/Button';

const TIMES: { label: string; hour: number }[] = [
  { label: '08:00', hour: 8 },
  { label: '12:00', hour: 12 },
  { label: '20:00', hour: 20 },
  { label: '22:00', hour: 22 },
];

interface ReminderSheetProps {
  visible: boolean;
  time: string | null;
  onSelect: (hour: number, minute: number) => void;
  onDisable: () => void;
  onClose: () => void;
}

export default function ReminderSheet({
  visible,
  time,
  onSelect,
  onDisable,
  onClose,
}: ReminderSheetProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const openCustomPicker = () => {
    const [storedHour, storedMinute] = time !== null ? time.split(':').map(Number) : [20, 0];
    const value = new Date();
    value.setHours(storedHour, storedMinute, 0, 0);
    DateTimePickerAndroid.open({
      mode: 'time',
      is24Hour: true,
      value,
      onChange: (event, selected) => {
        if (event.type === 'set' && selected !== undefined) {
          onSelect(selected.getHours(), selected.getMinutes());
        }
      },
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>Daily reminder</Text>
          <Text style={styles.body}>
            One notification a day, on your phone only. Nothing leaves the device.
          </Text>
          <View style={styles.chipRow}>
            {TIMES.map((option) => {
              const selected = time === option.label;
              return (
                <Pressable
                  key={option.label}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => onSelect(option.hour, 0)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={openCustomPicker}
            style={styles.customLink}
            hitSlop={6}
          >
            <Text style={styles.customLinkText}>
              {time !== null ? `Custom time (currently ${time})` : 'Pick a custom time'}
            </Text>
          </Pressable>
          {time !== null ? (
            <Button
              title="Turn off"
              variant="secondary"
              onPress={onDisable}
              style={styles.off}
            />
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(16,18,19,0.45)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 32,
    },
    handle: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.border,
      marginBottom: 16,
    },
    title: {
      color: c.ink,
      fontSize: 17,
      fontWeight: '700',
      marginBottom: 8,
    },
    body: {
      color: c.muted,
      fontSize: 14,
      lineHeight: 20,
      marginBottom: 20,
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
    customLink: {
      minHeight: 44,
      justifyContent: 'center',
      marginTop: 12,
    },
    customLinkText: {
      color: c.ink,
      fontSize: 14,
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    off: {
      marginTop: 20,
    },
  });
