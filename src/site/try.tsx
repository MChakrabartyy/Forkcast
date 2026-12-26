'use client';
import { useState } from 'react';
import { toDay } from '@/domain/dates';

interface Answer { suggestions: { recipe: { id: string; title: string; minutes: number | null }; reason: string }[]; unknown: string[] }

/** The same ranking the app uses, run on whatever the visitor types. */
export function TryIt({ start, first }: { start: string; first: Answer }) {
  const [text, setText] = useState(start);
  const [answer, setAnswer] = useState(first);
  const [state, setState] = useState<'ready' | 'busy' | 'failed'>('ready');
  const foods = text.split(/[,\n]/).map(name => name.trim().slice(0, 80)).filter(Boolean).slice(0, 20);
  return <div className="try">
    <form onSubmit={async event => {
      event.preventDefault();
      setState('busy');
      try {
        const response = await fetch('/api/v1/suggestions', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-rusk-day': toDay(new Date()) },
          body: JSON.stringify({ foods: foods.map(name => ({ name })), limit: 3 }),
        });
        if (!response.ok) throw new Error();
        setAnswer(await response.json());
        setState('ready');
      } catch { setState('failed'); }
    }}>
      <label className="label" htmlFor="foods">What needs eating?</label>
      <div className="add-bar"><input id="foods" className="field" value={text} onChange={event => setText(event.target.value)} maxLength={400} autoComplete="off" />
        <button className="button" disabled={state === 'busy' || !foods.length}>{state === 'busy' ? 'Looking…' : 'Find a dinner'}</button></div>
    </form>
    <div aria-live="polite">
      {state === 'failed' && <p className="over-text">That didn’t go through. Try again.</p>}
      <ul className="list">{answer.suggestions.map(({ recipe, reason }) => <li key={recipe.id}><a className="item" href={`/recipes/${recipe.id}`}>
        <span className="grow"><span className="name">{recipe.title}</span><span className="soft small">{reason}</span></span>{recipe.minutes && <span className="side">{recipe.minutes} min</span>}
      </a></li>)}</ul>
      {answer.unknown.length > 0 && <p className="soft small" style={{ marginTop: 8 }}>Rusk doesn’t know {answer.unknown.join(', ')} yet.</p>}
    </div>
  </div>;
}
