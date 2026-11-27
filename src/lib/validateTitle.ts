export function validateTitle(title: string): string {
  return title.trim() === '' ? 'Give your goal a title.' : '';
}
