import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, radius, useColors } from '../../../shared/theme';
import Button from '../../../shared/ui/Button';
import { validateTitle } from '../../../lib/validateTitle';

interface RenameModalProps {
  visible: boolean;
  initialTitle: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (title: string) => void;
}

export default function RenameModal({
  visible,
  initialTitle,
  busy = false,
  onCancel,
  onConfirm,
}: RenameModalProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [title, setTitle] = useState(initialTitle);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setTitle(initialTitle);
      setError('');
    }
  }, [visible, initialTitle]);

  const handleChange = (text: string) => {
    setTitle(text);
    if (error !== '' && text.trim() !== '') {
      setError('');
    }
  };

  const handleSave = () => {
    if (busy) {
      return;
    }
    const validationError = validateTitle(title);
    if (validationError !== '') {
      setError(validationError);
      return;
    }
    onConfirm(title.trim());
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!busy) {
          onCancel();
        }
      }}
    >
      <Pressable style={styles.overlay} onPress={busy ? undefined : onCancel}>
        <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>Rename goal</Text>
          <TextInput
            style={[styles.input, error !== '' && styles.inputError]}
            value={title}
            onChangeText={handleChange}
            placeholder="e.g. I will STOP smoking"
            placeholderTextColor={c.placeholder}
            autoCapitalize="sentences"
            autoFocus
          />
          {error !== '' ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.actions}>
            <Button
              title="Cancel"
              variant="secondary"
              onPress={onCancel}
              disabled={busy}
              style={styles.cancelButton}
            />
            <Button
              title="Save"
              onPress={handleSave}
              disabled={busy}
              style={styles.confirmButton}
            />
          </View>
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
      marginBottom: 16,
    },
    input: {
      backgroundColor: c.bg,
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
    actions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 20,
    },
    cancelButton: {
      flex: 1,
      backgroundColor: c.chipBg,
      borderWidth: 0,
    },
    confirmButton: {
      flex: 1,
    },
  });
