const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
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
