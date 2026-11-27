import { useCallback, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import {
  REMINDER_TIME_KEY,
  clearSetting,
  getSetting,
  setSetting,
} from '../../../shared/settings';
import { cancelDailyReminder, scheduleDailyReminder } from '../notifications';

export function useReminder() {
  const db = useSQLiteContext();
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const stored = await getSetting(db, REMINDER_TIME_KEY);
      if (mounted) {
        setTime(stored);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [db]);

  const enable = useCallback(
    async (hour: number, minute: number) => {
      const ok = await scheduleDailyReminder(hour, minute);
      if (!ok) {
        return false;
      }
      const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      await setSetting(db, REMINDER_TIME_KEY, value);
      setTime(value);
      return true;
    },
    [db],
  );

  const disable = useCallback(async () => {
    await cancelDailyReminder();
    await clearSetting(db, REMINDER_TIME_KEY);
    setTime(null);
  }, [db]);

  return { time, enable, disable };
}
