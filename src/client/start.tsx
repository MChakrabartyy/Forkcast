'use client';
import { useState } from 'react';
import { suggestUseBy } from '../domain/shelf.ts';
import { ingredient } from '../domain/catalogue.ts';
import type { Preferences } from '../domain/types.ts';
import type { Snapshot } from '../server/kitchens.ts';
import type { FoodInput } from './actions.ts';
import { FoodPicker } from './add-food.tsx';
import { Mark } from './mark.tsx';
import { Chips, Icon, Stepper, UseByDot } from './parts.tsx';
import { go } from './route.tsx';
import { avoidNames, avoidNote, dietNames } from './settings.tsx';
import { accept, send, useStore } from './store.ts';

export function Start() {
  const { today } = useStore();
  const [step, setStep] = useState<'hello' | 'eat' | 'food'>('hello');
  const [serves, setServes] = useState(2);
  const [diet, setDiet] = useState<Preferences['diet']>('anything');
  const [avoid, setAvoid] = useState<string[]>([]);
  const [foods, setFoods] = useState<FoodInput[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function open() {
    setBusy(true);
    setError('');
    try {
      const kitchen = await send<Snapshot>('POST', '/kitchens', { preferences: { serves, diet, avoid }, foods });
      go('/app', true);
      accept(kitchen);
    } catch (failed) {
      setError((failed as Error).message);
      setBusy(false);
    }
  }

  if (step === 'hello') return <main className="app bare start">
    <header className="top"><Mark /></header>
    <div>
    <h1>Cook what’s about to go.</h1>
    <p className="lead">Tell Rusk what’s in your kitchen. It knows how long each thing keeps, and picks a dinner that uses it in time.</p>
    <ul className="week-key">{[0, 1, 2, 3, 4, 5, 6].map(day => <li key={day}><span className={`dot day-${day}`} aria-hidden="true">{['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'][day]}</span></li>)}</ul>
    <p className="soft" style={{ marginTop: 14 }}>Every color is a day of the week, the way restaurant kitchens date their food.</p>
    <div className="stack section"><button className="button wide" onClick={() => setStep('eat')}>Set up my kitchen</button><button className="button plain wide" onClick={() => go('/app/join')}>Join a kitchen</button></div>
    <p className="soft small" style={{ marginTop: 14 }}>No account and no email.</p>
    </div>
    <div className="preview shot"><img src="/phone/tonight.webp" loading="lazy" alt="An example kitchen. Tonight’s dinner uses up the chicken thighs." width="780" height="1688" /></div>
  </main>;

  if (step === 'eat') return <main className="app bare">
    <header className="top"><button className="icon-button" aria-label="Back" onClick={() => setStep('hello')}><Icon name="back" /></button></header>
    <h1>How do you eat?</h1>
    <div className="stack section">
      <div className="between"><span className="label">Cooking for</span><Stepper label="Cooking for" value={serves} onChange={setServes} /></div>
      <div><p className="label" style={{ marginBottom: 6 }}>Diet</p><Chips wrap label="Diet" options={dietNames} value={diet} onChange={setDiet} /></div>
      <div><p className="label" style={{ marginBottom: 6 }}>Leave out</p><Chips wrap label="Leave out" options={avoidNames} value={avoid as (typeof avoidNames)[number][0][]} onChange={flag => setAvoid(avoid.includes(flag) ? avoid.filter(entry => entry !== flag) : [...avoid, flag])} />
        {avoid.length > 0 && <p className="soft small" style={{ marginTop: 8 }}>{avoidNote}</p>}</div>
      <button className="button wide" onClick={() => setStep('food')}>Next</button>
    </div>
  </main>;

  return <main className="app bare">
    <header className="top"><button className="icon-button" aria-label="Back" onClick={() => setStep('eat')}><Icon name="back" /></button></header>
    <h1>What’s in your kitchen?</h1>
    <p className="soft" style={{ margin: '8px 0 16px' }}>Five or six things is plenty to start.</p>
    {foods.length > 0 && <ul className="labels" style={{ marginBottom: 14 }}>{foods.map(food => <li key={food.id}>
      <UseByDot useBy={suggestUseBy(food.ingredientId ?? null, ingredient(food.ingredientId)?.home ?? 'fridge', today)} today={today} />{food.name}
      <button aria-label={`Remove ${food.name}`} onClick={() => setFoods(foods.filter(entry => entry.id !== food.id))}><Icon name="close" size={17} /></button>
    </li>)}</ul>}
    <FoodPicker today={today} taken={foods.flatMap(food => food.ingredientId ?? [])} onAdd={food => setFoods([...foods, food])} />
    {error && <p className="over-text" role="alert" style={{ marginTop: 12 }}>{error}</p>}
    <div className="sticky"><button className="button" disabled={busy} onClick={open}>{busy ? 'Opening…' : foods.length ? 'See tonight’s dinner' : 'Skip for now'}</button></div>
  </main>;
}

export function Join() {
  // The code travels after the #, which browsers never send to a server.
  const [code, setCode] = useState(() => decodeURIComponent(location.hash.slice(1)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { kitchen } = useStore();
  return <main className="app bare">
    <header className="top"><button className="icon-button" aria-label="Back" onClick={() => go('/app', true)}><Icon name="back" /></button></header>
    <h1>Join a kitchen</h1>
    <p className="soft" style={{ margin: '8px 0 18px' }}>Type an invite code from someone’s settings, or your own recovery key.</p>
    {kitchen && <p style={{ marginBottom: 14 }}>This phone leaves “{kitchen.kitchen.name}” when you join another.</p>}
    <form className="stack" onSubmit={async event => {
      event.preventDefault();
      setBusy(true);
      setError('');
      try {
        const joined = await send<Snapshot>('POST', '/kitchens/join', { code });
        go('/app', true);
        accept(joined);
      } catch (failed) {
        setError((failed as Error).message);
        setBusy(false);
      }
    }}>
      <label className="label">Code<input className="field" value={code} onChange={event => setCode(event.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="7K2M-9QXA" /></label>
      {error && <p className="over-text" role="alert">{error}</p>}
      <button className="button wide" disabled={busy || code.trim().length < 8}>{busy ? 'Joining…' : 'Join'}</button>
    </form>
  </main>;
}
