const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const dayMonth = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const fullDay = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const dayNumber = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;

export function chatTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? clock.format(date) : '';
}
export function dayLabel(value: string, now = new Date()) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const days = dayNumber(now) - dayNumber(date);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return (date.getFullYear() === now.getFullYear() ? dayMonth : fullDay).format(date);
}
export function inboxTime(value: string, now = new Date()) {
  const day = dayLabel(value, now);
  return day === 'Today' ? chatTime(value) : day;
}
export function relativeTime(value: string, now = Date.now()) {
  const seconds = (now - Date.parse(value)) / 1000;
  if (!Number.isFinite(seconds)) return '';
  if (seconds < 60) return 'Just now';
  for (const [unit, size] of [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ] as const) {
    if (seconds >= size) {
      const count = Math.floor(seconds / size);
      return count + ' ' + unit + (count === 1 ? '' : 's') + ' ago';
    }
  }
  return 'Just now';
}
