'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { daysBetween, weekday, type Day } from '../domain/dates.ts';
import type { Recipe } from '../domain/types.ts';

const paths = {
  tonight: 'M3 10h13v4a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM16 12h6M7 3v3M12 3v3',
  kitchen: 'M6 2.5h12a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.500a1 1 0 0 1 1-1zM5 9.500h14M8.500 5.500v1.500M8.500 12.500v3',
  week: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4',
  shop: 'M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6',
  recipes: 'M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
  add: 'M12 5v14M5 12h14', less: 'M5 12h14', close: 'M6 6l12 12M18 6L6 18', done: 'M5 12.500l4.500 4.500L19 7.500',
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20',
  scan: 'M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.500 9v6M16 9v6', save: 'M6 3.500h12V21l-6-4.500L6 21z',
} as const;

export function Icon({ name, size = 23, fill = false }: { name: keyof typeof paths; size?: number; fill?: boolean }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

const letters = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** A plain day, as in the week plan. */
export function DayDot({ day }: { day: Day }) {
  return <span className={`dot day-${weekday(day)}`} aria-hidden="true">{letters[weekday(day)]}</span>;
}

/** Color only means a day when that day is within the week. Anything further out shows how long is left. */
export function UseByDot({ useBy, today }: { useBy: Day | null; today: Day }) {
  if (!useBy) return <span className="dot keeps" aria-hidden="true" />;
  const left = daysBetween(today, useBy);
  if (left < 0) return <span className="dot over" aria-hidden="true">!</span>;
  if (left < 7) return <DayDot day={useBy} />;
  return <span className="dot far" aria-hidden="true">{left < 14 ? `${left}d` : left < 70 ? `${Math.round(left / 7)}w` : `${Math.round(left / 30)}m`}</span>;
}

export const photoOf = (recipe: Recipe) => recipe.photo ? `/photos/${recipe.id}.webp` : null;

export function Thumb({ recipe }: { recipe: Recipe }) {
  const photo = photoOf(recipe);
  return photo ? <img className="thumb" src={photo} alt="" loading="lazy" width="64" height="64" /> : null;
}

export function minutes(recipe: Recipe): string | null {
  if (!recipe.minutes) return null;
  const hours = Math.floor(recipe.minutes / 60);
  const rest = recipe.minutes % 60;
  const text = hours ? `${hours} hr${rest ? ` ${rest} min` : ''}` : `${rest} min`;
  return recipe.roughTime ? `About ${text}` : text;
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, []);
  return <dialog ref={ref} className="sheet" aria-labelledby={id} onClose={onClose}
    onClick={event => { if (event.target === ref.current) ref.current.close(); }}>
    <div className="top"><h2 id={id}>{title}</h2><button className="icon-button" aria-label="Close" onClick={() => ref.current?.close()}><Icon name="close" /></button></div>
    {children}
  </dialog>;
}

export function Stepper({ label, value, min = 1, max = 12, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (value: number) => void }) {
  return <div className="stepper" role="group" aria-label={label}>
    <button className="icon-button" aria-label="Fewer" disabled={value <= min} onClick={() => onChange(value - 1)}><Icon name="less" size={19} /></button>
    <output>{value}</output>
    <button className="icon-button" aria-label="More" disabled={value >= max} onClick={() => onChange(value + 1)}><Icon name="add" size={19} /></button>
  </div>;
}

export function Chips<Value extends string>({ label, options, value, onChange, wrap = false }: {
  label: string; options: readonly (readonly [Value, string])[]; value: Value | readonly Value[]; onChange: (value: Value) => void; wrap?: boolean;
}) {
  return <div className={wrap ? 'chips wrap' : 'chips'} role="group" aria-label={label}>
    {options.map(([id, name]) => <button key={id} className="chip" aria-pressed={typeof value === 'string' ? value === id : value.includes(id)} onClick={() => onChange(id)}>{name}</button>)}
  </div>;
}
