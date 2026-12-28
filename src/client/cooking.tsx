'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { isStaple } from '../domain/catalogue.ts';
import { addDays, daysBetween, weekday, weekdayNames } from '../domain/dates.ts';
import { findTimers, formatAmount } from '../domain/parse.ts';
import { match, reason, standsFor, suits, usable } from '../domain/rank.ts';
import type { Line, Recipe } from '../domain/types.ts';
import { newId } from './add-food.tsx';
import { DayDot, Icon, photoOf, Sheet, Stepper, UseByDot } from './parts.tsx';
import { A, back, go } from './route.tsx';
import { Facts } from './screens.tsx';
import { act, say, useKitchen } from './store.ts';

function lineText(line: Line, scale: number, units: 'us' | 'metric'): string {
  if (line.qty === null || line.unit === null || scale === 1) return line.raw;
  return `${formatAmount(line.qty * scale, line.unit, units)} ${line.rest}`;
}

function useServes(recipe: Recipe): [number, (value: number) => void] {
  const { plan, today, preferences } = useKitchen();
  const planned = plan.find(meal => meal.day === today && meal.recipeId === recipe.id);
  return useState(recipe.serves ? planned?.serves ?? preferences.serves : 1);
}

function Lines({ recipe, serves }: { recipe: Recipe; serves: number }) {
  const { pantry, today, preferences } = useKitchen();
  const stock = usable(pantry, today);
  return <ul className="list lines">{recipe.lines.map((line, index) => {
    const have = line.item && stock.find(item => standsFor(item.ingredientId!, line.item!));
    return <li key={index}><span>{lineText(line, recipe.serves ? serves / recipe.serves : 1, preferences.units)}</span>{have && !isStaple(line.item) && <span className="have">Have it</span>}</li>;
  })}</ul>;
}

export function RecipeScreen({ recipe }: { recipe: Recipe }) {
  const { today, pantry, saved, plan, preferences } = useKitchen();
  const [serves, setServes] = useServes(recipe);
  const [planning, setPlanning] = useState(false);
  const result = match(recipe, pantry, today);
  const isSaved = saved.includes(recipe.id);
  return <>
    <header className="top">
      <button className="icon-button" aria-label="Back" onClick={() => back('/app/recipes')}><Icon name="back" /></button>
      <button className="icon-button" aria-label={isSaved ? 'Remove from saved' : 'Save recipe'} aria-pressed={isSaved} onClick={() => act({ type: 'save', recipeId: recipe.id, saved: !isSaved })}><Icon name="save" fill={isSaved} /></button>
    </header>
    {photoOf(recipe) && <img className="cover" src={photoOf(recipe)!} alt={recipe.title} />}
    <h1>{recipe.title}</h1>
    <div style={{ margin: '10px 0' }}><Facts recipe={recipe} /></div>
    {recipe.note && <p>{recipe.note}</p>}
    <p className="soft" style={{ marginTop: 8 }}>{reason(result, today)}</p>
    {recipe.own && !suits(recipe, preferences) && <p className="soft" style={{ marginTop: 8 }}>{recipe.known ? 'This doesn’t fit your diet settings, so Rusk won’t suggest it.' : 'Rusk can’t read every ingredient, so it can’t tell if this fits your diet settings and won’t suggest it.'}</p>}
    <section className="section">
      <div className="between" style={{ marginBottom: 10 }}><h2>What goes in</h2>{recipe.serves && <Stepper label="Servings" value={serves} onChange={setServes} />}</div>
      <Lines recipe={recipe} serves={serves} />
    </section>
    <section className="section"><h2>How it’s made</h2><ol className="steps">{recipe.steps.map((step, index) => <li key={index}><p>{step}</p></li>)}</ol></section>
    {recipe.own && <p className="section row"><A className="button plain" href={`/app/recipes/${recipe.id}/edit`}>Edit</A>{recipe.source && <a className="link" href={recipe.source} target="_blank" rel="noreferrer">From {new URL(recipe.source).hostname.replace(/^www\./, '')}</a>}</p>}
    {recipe.author && <p className="section soft small">Recipe by {recipe.author}, shared in the public domain.</p>}
    <div className="sticky"><A className="button" href={`/app/recipes/${recipe.id}/cook`}>Start cooking</A><button className="button plain" onClick={() => setPlanning(true)}>Plan it</button></div>
    {planning && <Sheet title="Which night?" onClose={() => setPlanning(false)}><ul className="list">{Array.from({ length: 7 }, (_, index) => addDays(today, index)).map(day => {
      const taken = plan.find(meal => meal.day === day);
      return <li key={day}><button className="item" onClick={() => {
        act({ type: 'plan', day, recipeId: recipe.id, ...(recipe.serves && { serves }) });
        setPlanning(false);
        say(`Planned for ${day === today ? 'tonight' : weekdayNames[weekday(day)]}. Your shopping list is updated.`);
      }}><DayDot day={day} /><span className="grow"><span className="name">{day === today ? 'Tonight' : weekdayNames[weekday(day)]}</span></span>{taken && <span className="side">{taken.recipeId === recipe.id ? 'Already here' : 'Replaces a dinner'}</span>}</button></li>;
    })}</ul></Sheet>}
  </>;
}

interface Timer { id: string; label: string; endsAt: number; done: boolean }

const clock = (seconds: number) => {
  const left = Math.max(0, Math.ceil(seconds));
  const hours = Math.floor(left / 3600);
  return `${hours ? `${hours}:` : ''}${String(Math.floor(left / 60) % 60).padStart(hours ? 2 : 1, '0')}:${String(left % 60).padStart(2, '0')}`;
};

export function Cook({ recipe }: { recipe: Recipe }) {
  const place = `rusk.step.${recipe.id}`;
  const [step, setStep] = useState(() => Math.min(Number(sessionStorage.getItem(place)) || 0, recipe.steps.length - 1));
  const [timers, setTimers] = useState<Timer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [panel, setPanel] = useState<'lines' | 'finish' | null>(null);
  const [serves] = useServes(recipe);
  const sound = useRef<AudioContext | null>(null);
  const text = recipe.steps[step]!;
  const suggested = useMemo(() => findTimers(text), [text]);
  const last = step === recipe.steps.length - 1;

  useEffect(() => { sessionStorage.setItem(place, String(step)); }, [place, step]);

  // Keep the screen on, and ask again after the phone has been away from the page.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const hold = async () => {
      if (document.visibilityState !== 'visible') return;
      try { lock = await navigator.wakeLock?.request('screen'); } catch { /* Low battery can refuse it. */ }
    };
    void hold();
    document.addEventListener('visibilitychange', hold);
    return () => { document.removeEventListener('visibilitychange', hold); void lock?.release(); };
  }, []);

  const running = timers.some(timer => !timer.done);
  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, [running]);

  useEffect(() => {
    if (!timers.some(timer => !timer.done && timer.endsAt <= now)) return;
    setTimers(list => list.map(timer => timer.endsAt <= now ? { ...timer, done: true } : timer));
    navigator.vibrate?.([300, 150, 300, 150, 300]);
    const audio = sound.current;
    if (audio) for (let beat = 0; beat < 4; beat += 1) {
      const tone = audio.createOscillator();
      const level = audio.createGain();
      tone.frequency.value = 880;
      level.gain.value = 0.25;
      tone.connect(level).connect(audio.destination);
      tone.start(audio.currentTime + beat * 0.45);
      tone.stop(audio.currentTime + beat * 0.45 + 0.22);
    }
  }, [now, timers]);

  function startTimer(label: string, seconds: number) {
    // Phones only allow sound that began with a tap, so the timer's tap opens it.
    sound.current ??= new AudioContext();
    void sound.current.resume();
    setNow(Date.now());
    setTimers(list => [...list, { id: newId(), label, endsAt: Date.now() + seconds * 1000, done: false }]);
  }

  return <main className="cook">
    <header className="top">
      <button className="icon-button" aria-label="Stop cooking" onClick={() => back(`/app/recipes/${recipe.id}`)}><Icon name="close" /></button>
      <span className="label">Step {step + 1} of {recipe.steps.length}</span>
      <button className="link" onClick={() => setPanel('lines')}>Ingredients</button>
    </header>
    <div className="progress" aria-hidden="true">{recipe.steps.map((_, index) => <span key={index} className={index <= step ? 'past' : undefined} />)}</div>
    <div className={text.length > 260 ? 'step long' : 'step'}>
      <p aria-live="polite">{text}</p>
      {suggested.length > 0 && <div className="chips wrap">{suggested.map(timer => <button key={timer.label} className="chip" onClick={() => startTimer(timer.label, timer.seconds)}>Start {timer.label} timer</button>)}</div>}
    </div>
    {timers.length > 0 && <ul className="timers">{timers.map(timer => <li key={timer.id} className={timer.done ? 'timer up' : 'timer'} role={timer.done ? 'alert' : undefined}>
      <span>{timer.done ? `${timer.label} is up` : timer.label}</span><span className="row">{!timer.done && <b>{clock((timer.endsAt - now) / 1000)}</b>}
        <button className="icon-button" aria-label={timer.done ? 'Dismiss timer' : 'Cancel timer'} onClick={() => setTimers(list => list.filter(entry => entry.id !== timer.id))}><Icon name="close" size={20} /></button></span>
    </li>)}</ul>}
    <nav aria-label="Steps">
      <button className="button plain" disabled={!step} onClick={() => setStep(step - 1)}>Back</button>
      <button className="button" onClick={() => last ? setPanel('finish') : setStep(step + 1)}>{last ? 'Done cooking' : 'Next step'}</button>
    </nav>
    {panel === 'lines' && <Sheet title="What goes in" onClose={() => setPanel(null)}><Lines recipe={recipe} serves={serves} /></Sheet>}
    {panel === 'finish' && <Finish recipe={recipe} onClose={() => setPanel(null)} onDone={() => sessionStorage.removeItem(place)} />}
  </main>;
}

function Finish({ recipe, onClose, onDone }: { recipe: Recipe; onClose: () => void; onDone: () => void }) {
  const { pantry, today } = useKitchen();
  const uses = match(recipe, pantry, today).uses;
  // One dinner usually finishes food that is nearly due. It rarely finishes the butter or a bag of onions.
  const [finished, setFinished] = useState(() => uses.filter(item => item.useBy && daysBetween(today, item.useBy) <= 7).map(item => item.id));
  const [portions, setPortions] = useState(0);
  const [ids] = useState(() => ({ meal: newId(), leftovers: newId() }));
  return <Sheet title="What’s gone?" onClose={onClose}>
    <div className="stack">
      {uses.length > 0 ? <><p className="soft">Tick what you used up. The rest stays in your kitchen.</p>
        <ul className="list">{uses.map(item => {
          const gone = finished.includes(item.id);
          return <li key={item.id}><button className="item" role="checkbox" aria-checked={gone} onClick={() => setFinished(gone ? finished.filter(id => id !== item.id) : [...finished, item.id])}>
            <span className="tick"><Icon name="done" size={18} /></span><span className="grow"><span className="name">{item.name}</span></span><UseByDot useBy={item.useBy} today={today} />
          </button></li>;
        })}</ul></> : <p className="soft">None of the food in your kitchen went into this one.</p>}
      <div className="between"><span className="label">Leftover portions</span><Stepper label="Leftover portions" value={portions} min={0} onChange={setPortions} /></div>
      <button className="button wide" onClick={() => {
        act({ type: 'cooked', id: ids.meal, recipeId: recipe.id, title: recipe.title, finished, leftovers: portions ? { id: ids.leftovers, portions } : null });
        onDone();
        go('/app', true);
        say(portions ? 'Enjoy it. The leftovers are in your fridge list.' : 'Enjoy it.');
      }}>Finish</button>
    </div>
  </Sheet>;
}
