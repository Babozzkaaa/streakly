const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatDayLabel(dateISO: string): string {
  const [year, month, day] = dateISO.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()];
  return `${weekday}, ${MONTHS[month - 1]} ${day}`;
}

export function formatShortDate(dateISO: string): string {
  const [, month, day] = dateISO.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

export function formatMonthShort(dateISO: string): string {
  const [, month] = dateISO.split('-').map(Number);
  return MONTHS[month - 1];
}

export function formatMonthLong(dateISO: string): string {
  const [, month] = dateISO.split('-').map(Number);
  return FULL_MONTHS[month - 1];
}

export function formatGoalTimeLeft(days: number, compact = false): string {
  if (days <= 0) return 'Deadline passed';
  if (compact) return `${days}d left`;
  return days === 1 ? '1 day left' : `${days} days left`;
}

export function formatMatrixMonthRange(startISO: string, endISO: string): string {
  const [startYear, startMonth] = startISO.split('-').map(Number);
  const [endYear, endMonth] = endISO.split('-').map(Number);
  if (startYear === endYear && startMonth === endMonth) {
    return `${MONTHS[endMonth - 1]} ${endYear}`;
  }
  if (startYear === endYear) {
    return `${MONTHS[startMonth - 1]} – ${MONTHS[endMonth - 1]} ${endYear}`;
  }
  return `${MONTHS[startMonth - 1]} ${startYear} – ${MONTHS[endMonth - 1]} ${endYear}`;
}
