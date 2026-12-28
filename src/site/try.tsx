'use client';
import { useEffect, useRef, useState } from 'react';
import { UseByDot } from '@/client/parts';
import { daysBetween, toDay, weekday, weekdayNames, type Day } from '@/domain/dates';

interface Food { name: string; useBy: Day | null }
interface Answer {
  suggestions: { recipe: { id: string; title: string; minutes: number | null; photo: string | null }; uses: Food[]; missing: string[] }[];
  unknown: string[];
  unused: string[];
}

const samples = ['tofu, broccoli', 'leftover rice, eggs', 'potatoes, leeks, cream'];
const list = new Intl.ListFormat('en-US');

/** “by Thursday” inside the week, when a dot and a weekday say the same thing. */
function due(useBy: Day | null, today: Day): string {
  if (!useBy) return 'keeps';
  const left = daysBetween(today, useBy);
  return left < 1 ? 'today' : left < 7 ? `by ${weekdayNames[weekday(useBy)]}` : left < 14 ? 'next week' : `${Math.round(left / 7)} weeks`;
}

/** The first thing on the home page: type what needs eating and get three real dinners. The first answer is worked out when the site is built. */
export function TryIt({ start, first, built }: { start: string; first: Answer; built: Day }) {
  const [text, setText] = useState(start);
  const [answer, setAnswer] = useState(first);
  // The day the answer counts from. It moves to the visitor's own day as soon as the page can ask for it.
  const [today, setToday] = useState<Day>(built);
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready');
  const latest = useRef(0);
  const read = (value: string) => value.split(/[,\n]/).map(name => name.trim().slice(0, 80)).filter(Boolean).slice(0, 20);
  const foods = read(text);

  async function find(value: string, quiet = false) {
    const turn = ++latest.current;
    if (!quiet) setState('busy');
    try {
      const day = toDay(new Date());
      const response = await fetch('/api/v1/suggestions', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-rusk-day': day },
        body: JSON.stringify({ foods: read(value).map(name => ({ name })), limit: 3 }),
      });
      if (!response.ok) throw new Error();
      const found = await response.json() as Answer;
      if (turn !== latest.current) return;
      setAnswer(found);
      setToday(day);
      setState('ready');
    } catch { if (turn === latest.current && !quiet) setState('failed'); }
  }

  // The page was built on another day, so its dots may be out of date. Ask again only then.
  useEffect(() => { if (toDay(new Date()) !== built) void find(start, true); }, []);

  return <div className="try">
    <form className="ask" onSubmit={event => { event.preventDefault(); if (foods.length) void find(text); }}>
      <label htmlFor="foods">What needs eating?</label>
      <input id="foods" value={text} onChange={event => setText(event.target.value)} maxLength={400} autoComplete="off" autoCapitalize="none" enterKeyHint="search" />
      <button className="button" disabled={!foods.length} aria-busy={state === 'busy'}>{state === 'busy' ? 'Looking…' : 'Find a dinner'}</button>
    </form>
    <p className="samples"><span>Or try</span>{samples.map(sample => <button key={sample} type="button" onClick={() => { setText(sample); void find(sample); }}>{sample}</button>)}</p>
    <div aria-live="polite" className={state === 'busy' ? 'busy' : undefined}>
      {state === 'failed' && <p className="note" role="alert">That didn’t go through. Check your connection and try again.</p>}
      {answer.suggestions.length > 0 && <ul className="found">{answer.suggestions.map(({ recipe, uses, missing }) => <li key={recipe.id}><a href={`/recipes/${recipe.id}`}>
        {recipe.photo && <img src={recipe.photo} alt="" width="460" height="345" />}
        <span className="body">
          <strong>{recipe.title}</strong>
          <span className="soft small">{[recipe.minutes && `${recipe.minutes} min`, missing.length ? `${missing.length} to buy` : 'nothing to buy'].filter(Boolean).join(', ')}</span>
          <span className="using">{uses.slice(0, 3).map(food => <span key={food.name}><UseByDot useBy={food.useBy} today={today} />{food.name.toLowerCase()} <span className="soft">{due(food.useBy, today)}</span></span>)}</span>
        </span>
      </a></li>)}</ul>}
      {!answer.suggestions.length && <p className="note">None of our dinners use that. Try one more food, or <a href="/recipes">look through the recipes</a>.</p>}
      {answer.unknown.length > 0 && <p className="note">Rusk doesn’t know {list.format(answer.unknown)} yet.</p>}
      {answer.suggestions.length > 0 && answer.unused.length > 0 && <p className="note">Nothing here uses the {list.format(answer.unused.map(name => name.toLowerCase()))}.</p>}
    </div>
  </div>;
}

const colors = ['blue', 'yellow', 'red', 'brown', 'green', 'orange'];

/** Says why the page has today's color. Sunday is ink, which is black on light screens and white on dark ones. */
export function TodayNote() {
  const [day, setDay] = useState<number | null>(null);
  useEffect(() => setDay(weekday(toDay(new Date()))), []);
  return <p>Kitchens put a colored dot on food, one color for each day. {day === null ? 'This page wears today’s.' : `It’s ${weekdayNames[day]}, so this page is ${colors[day] ?? 'plain'}.`}</p>;
}
