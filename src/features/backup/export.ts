import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function exportDatabase(): Promise<
  'shared' | 'unavailable' | 'missing'
> {
  const source = new File(new Directory(Paths.document, 'SQLite'), 'streakly.db');
  if (!source.exists) {
    return 'missing';
  }
  if (!(await Sharing.isAvailableAsync())) {
    return 'unavailable';
  }
  await Sharing.shareAsync(source.uri, {
    mimeType: 'application/octet-stream',
    dialogTitle: 'Export Streakly backup',
  });
  return 'shared';
}
