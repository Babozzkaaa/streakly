import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

function todayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// ponytail: rolls over when the app returns to the foreground, which is how a
// phone actually crosses midnight. An app left open and awake past midnight
// keeps yesterday until it is backgrounded once — add a midnight timer if that
// ever bites.
export function useToday(): string {
  const [today, setToday] = useState(todayISO);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setToday(todayISO());
      }
    });
    return () => subscription.remove();
  }, []);

  return today;
}
