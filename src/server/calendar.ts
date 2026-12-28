import { addDays, type Day } from '../domain/dates.ts';
import { bookWith } from './book.ts';
import type { Snapshot } from './kitchens.ts';

const escape = (text: string) => text.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');

/** RFC 5545 allows 75 bytes a line. The rest continues on a new line that starts with a space. */
function fold(line: string): string {
  const parts: string[] = [];
  let current = '';
  for (const char of line) {
    if (Buffer.byteLength(current + char) > 73) { parts.push(current); current = ''; }
    current += char;
  }
  return [...parts, current].join('\r\n ');
}

export function calendar(state: Snapshot, origin: string, stamp = new Date()): string {
  const now = `${stamp.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const event = (uid: string, day: Day, title: string, lines: string[] = []) => [
    'BEGIN:VEVENT', `UID:${uid}@rusk`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${day.replace(/-/g, '')}`,
    `DTEND;VALUE=DATE:${addDays(day, 1).replace(/-/g, '')}`, `SUMMARY:${escape(title)}`, ...lines, 'TRANSP:TRANSPARENT', 'END:VEVENT',
  ];
  const book = bookWith(state.own);
  const byDay = Map.groupBy(state.pantry.filter(item => item.useBy), item => item.useBy!);
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rusk//Kitchen//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escape(state.kitchen.name)}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    ...state.plan.filter(meal => !meal.cooked).flatMap(meal => event(`dinner-${meal.day}-${state.kitchen.id}`, meal.day, `Dinner: ${book.get(meal.recipeId)!.title}`,
      [`URL:${origin}/app/recipes/${meal.recipeId}`])),
    ...[...byDay].flatMap(([day, items]) => event(`use-by-${day}-${state.kitchen.id}`, day, `Use up: ${items.map(item => item.name).join(', ')}`,
      ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Use up today', 'TRIGGER:PT9H', 'END:VALARM'])),
    'END:VCALENDAR',
  ].map(fold).join('\r\n') + '\r\n';
}
