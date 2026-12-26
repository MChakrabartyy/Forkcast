/** Days are plain 'YYYY-MM-DD' strings in the cook's own time zone, so nothing shifts when the server is elsewhere. */
export type Day = string;

const utc = (day: Day) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));

export function toDay(date: Date): Day {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function addDays(day: Day, count: number): Day {
  return new Date(utc(day) + count * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

export function isDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(utc(value)).toISOString().slice(0, 10) === value;
}

/** 0 is Monday, the order the day dots are printed in. */
export function weekday(day: Day): number {
  return (new Date(utc(day)).getUTCDay() + 6) % 7;
}

export const weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export function shortDate(day: Day): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(utc(day));
}

/** How a use-by day reads next to a food. */
export function dayLabel(day: Day, today: Day): string {
  const left = daysBetween(today, day);
  if (left < -1) return `${-left} days over`;
  if (left === -1) return 'Yesterday';
  if (left === 0) return 'Today';
  if (left === 1) return 'Tomorrow';
  if (left < 7) return weekdayNames[weekday(day)]!;
  return shortDate(day);
}
