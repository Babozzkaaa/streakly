import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { parseTrackerBackup } from '../../../lib/trackerBackup';
import { colors } from '../../../shared/theme';
import type { TrackerApi, TrackerState } from '../../../shared/tracker';
import Button from '../../../shared/ui/Button';
import ConfirmModal from '../../../shared/ui/ConfirmModal';
import TrackerPage, { trackerPageStyles as styles } from '../../../shared/ui/TrackerPage';
import TrackerText, { TrackerInput } from '../../../shared/ui/TrackerText';
import { chooseBackup, copyBackup, shareBackup } from '../backupFiles';

export default function BackupScreen({
  tracker,
  mode,
  onBack,
}: {
  tracker: TrackerApi;
  mode: 'import' | 'export';
  onBack: () => void;
}) {
  const [text, setText] = useState('');
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [backup, setBackup] = useState<TrackerState | null>(null);
  const actionRunning = useRef(false);
  const exporting = mode === 'export';
  const json = exporting ? JSON.stringify(tracker.state, null, 2) : text;

  async function run(action: () => Promise<void>) {
    if (actionRunning.current) return;
    actionRunning.current = true;
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'The backup operation failed. Try again.',
        error: true,
      });
    } finally {
      actionRunning.current = false;
      setBusy(false);
    }
  }

  return (
    <TrackerPage
      title={exporting ? 'Export Streakly Backup' : 'Import Streakly Backup'}
      backLabel="Settings"
      onBack={onBack}
    >
      <TrackerText style={styles.body}>
        {exporting
          ? 'Save your habits, check-in logs, tasks and archive as a JSON file, or copy it directly.'
          : 'Paste a Streakly JSON backup or choose a .json file to restore your records.'}
      </TrackerText>
      {!exporting ? (
        <Button
          title="Choose .json file"
          icon="file"
          variant="secondary"
          disabled={busy}
          onPress={() =>
            void run(async () => {
              const selected = await chooseBackup();
              if (selected !== null) setText(selected);
            })
          }
        />
      ) : null}
      <TrackerInput
        accessibilityLabel="Backup JSON"
        autoCapitalize="none"
        autoCorrect={false}
        multiline
        editable={!exporting && !busy}
        placeholder="Paste Streakly JSON backup here"
        placeholderTextColor={colors.placeholder}
        value={json}
        onChangeText={(value) => {
          setText(value);
          setMessage(null);
        }}
        style={[styles.input, local.input]}
      />
      {message ? (
        <TrackerText
          accessibilityRole={message.error ? 'alert' : 'text'}
          accessibilityLiveRegion="polite"
          style={message.error ? styles.error : styles.body}
        >
          {message.text}
        </TrackerText>
      ) : null}
      <View style={styles.row}>
        {exporting ? (
          <>
            <Button
              title="Copy JSON"
              icon="copy"
              variant="secondary"
              disabled={busy}
              onPress={() =>
                void run(async () => {
                  await copyBackup(json);
                  setMessage({ text: 'JSON copied to clipboard.', error: false });
                })
              }
            />
            <Button
              title="Save .json"
              icon="download"
              disabled={busy}
              onPress={() => void run(() => shareBackup(json, tracker.today))}
            />
          </>
        ) : (
          <Button
            title="Restore Data"
            disabled={busy || !text.trim()}
            onPress={() =>
              void run(async () => {
                if (text.length > 10 * 1024 * 1024)
                  throw new Error('Choose a backup smaller than 10 MB.');
                setBackup(parseTrackerBackup(text, tracker.today));
              })
            }
          />
        )}
      </View>
      <ConfirmModal
        visible={backup !== null}
        title="Restore this backup?"
        body="This replaces your current records and settings with the contents of the backup."
        confirmLabel="Restore Data"
        destructive={false}
        busy={busy}
        onCancel={() => setBackup(null)}
        onConfirm={() => {
          if (!backup) return;
          void run(async () => {
            try {
              await tracker.replace(backup);
              setText('');
              setMessage({ text: 'Backup restored successfully.', error: false });
            } finally {
              setBackup(null);
            }
          });
        }}
      />
    </TrackerPage>
  );
}

const local = StyleSheet.create({
  input: { height: 235, textAlignVertical: 'top', fontFamily: 'monospace', fontSize: 13 },
});
