import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

const maxBackupSize = 10 * 1024 * 1024;

export async function chooseBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', 'application/octet-stream'],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if ((asset.size ?? 0) > maxBackupSize) throw new Error('Choose a backup smaller than 10 MB.');
  return asset.file ? asset.file.text() : new File(asset.uri).text();
}

export async function copyBackup(json: string): Promise<void> {
  if (!(await Clipboard.setStringAsync(json)))
    throw new Error('Clipboard unavailable. Select and copy the JSON instead.');
}

export async function shareBackup(json: string, today: string): Promise<void> {
  const name = `streakly-backup-${today}.json`;
  if (Platform.OS === 'web') {
    const href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = href;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    return;
  }
  if (!(await Sharing.isAvailableAsync()))
    throw new Error('File sharing unavailable. Use Copy JSON instead.');
  const file = new File(Paths.cache, name);
  file.write(json);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Save Streakly backup',
  });
}
