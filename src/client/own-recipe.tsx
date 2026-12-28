'use client';
import { useMemo, useState } from 'react';
import { noRoom, splitLines, toDraft, type Draft } from '../domain/own.ts';
import { parseLine } from '../domain/parse.ts';
import type { Course, Recipe } from '../domain/types.ts';
import { newId } from './add-food.tsx';
import { Chips, Icon, Sheet } from './parts.tsx';
import { back, go } from './route.tsx';
import { act, discard, say, send, useKitchen } from './store.ts';

const kinds: readonly (readonly [Course, string])[] = [['dinner', 'Dinner'], ['soup', 'Soup'], ['light', 'Light'], ['breakfast', 'Breakfast'], ['side', 'Side'], ['sweet', 'Sweet']];
const whole = (text: string, max: number) => Math.min(max, Math.max(0, Math.round(Number(text)) || 0)) || null;

export function EditRecipe({ recipe }: { recipe?: Recipe }) {
  const { own, unsaved } = useKitchen();
  // A recipe the server refused comes back here, so it can be saved once there is room.
  const [refused] = useState(() => recipe ? undefined : unsaved[0]);
  const [draft] = useState<Draft>(() => recipe ? toDraft(recipe) : refused ?? { id: newId(), title: '', course: 'dinner', minutes: null, serves: null, ingredients: [], steps: [], source: null });
  const [link, setLink] = useState('');
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState('');
  const [title, setTitle] = useState(draft.title);
  const [course, setCourse] = useState(draft.course);
  const [time, setTime] = useState(String(draft.minutes ?? ''));
  const [serves, setServes] = useState(String(draft.serves ?? ''));
  const [ingredients, setIngredients] = useState(draft.ingredients.join('\n'));
  const [steps, setSteps] = useState(draft.steps.join('\n\n'));
  const [source, setSource] = useState(draft.source);
  const [removing, setRemoving] = useState(false);
  const lines = useMemo(() => splitLines(ingredients).map(parseLine), [ingredients]);
  const unread = lines.filter(line => !line.item);

  async function read() {
    setReading(true);
    setProblem('');
    try {
      const { recipe: found } = await send<{ recipe: Omit<Draft, 'id' | 'course'> }>('POST', '/kitchen/recipes/read', { url: /^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}` });
      setTitle(found.title);
      setTime(String(found.minutes ?? ''));
      setServes(String(found.serves ?? ''));
      setIngredients(found.ingredients.join('\n'));
      setSteps(found.steps.join('\n\n'));
      setSource(found.source);
      if (!found.steps.length) setProblem('That page didn’t list its steps. Copy them in below.');
    } catch (error) {
      setProblem((error as Error).message);
    }
    setReading(false);
  }

  function save() {
    const next: Draft = { id: draft.id, title: title.trim(), course, minutes: whole(time, 2880), serves: whole(serves, 20), ingredients: splitLines(ingredients), steps: splitLines(steps), source };
    const wrong = !next.title ? 'Give it a name.' : !next.ingredients.length ? 'Add at least one ingredient.' : !next.steps.length ? 'Add at least one step.'
      : next.ingredients.length > 60 ? 'Rusk takes up to 60 ingredients.' : next.ingredients.some(line => line.length > 200) ? 'Put each ingredient on its own line.'
      : next.steps.length > 40 ? 'Rusk takes up to 40 steps.' : next.steps.some(step => step.length > 1500) || JSON.stringify(next).length > 15_900 ? 'That recipe is too long. Split up or shorten the steps.' : noRoom(own, next) ?? '';
    setProblem(wrong);
    if (wrong) return;
    act({ type: 'keepRecipe', draft: next });
    go(`/app/recipes/${next.id}`, true);
    say(recipe ? 'Saved.' : 'Added. Rusk can plan with it now.');
  }

  return <>
    <header className="top"><button className="icon-button" aria-label="Back" onClick={() => back('/app/recipes')}><Icon name="back" /></button></header>
    <h1>{recipe ? 'Edit recipe' : 'Add your recipe'}</h1>
    {refused && <p className="soft" style={{ margin: '14px 0 26px' }}>This one wasn’t saved, so here it is again.</p>}
    {!recipe && !refused && <form style={{ margin: '14px 0 26px' }} onSubmit={event => { event.preventDefault(); if (link.trim() && !reading) void read(); }}>
      <label className="label" htmlFor="recipe-link">Copy it from a link</label>
      <div className="add-bar"><input id="recipe-link" className="field" type="text" inputMode="url" autoCapitalize="none" autoComplete="off" value={link} maxLength={500} placeholder="Paste a recipe’s address" onChange={event => setLink(event.target.value)} />
        <button className="button plain" disabled={!link.trim() || reading}>{reading ? 'Reading…' : 'Read it'}</button></div>
      <p className="soft small" style={{ marginTop: 8 }}>Or type it in below. Only your kitchen can see it.</p>
    </form>}
    <form className="stack" onSubmit={event => { event.preventDefault(); save(); }}>
      <label className="label">Name<input className="field" value={title} maxLength={80} onChange={event => setTitle(event.target.value)} /></label>
      <label className="label">Ingredients, one on each line<textarea className="field" value={ingredients} maxLength={9000} placeholder={'400 g spaghetti\n2 eggs\n1 onion, chopped'} onChange={event => setIngredients(event.target.value)} /></label>
      {unread.length > 0 && <p className="soft small" role="status">Rusk doesn’t know {unread.slice(0, 3).map(line => `“${line.raw}”`).join(', ')}{unread.length > 3 && ` and ${unread.length - 3} more`}. You can still save, but {unread.length === 1 ? 'it' : 'they'} won’t go on your shopping list.</p>}
      <label className="label">Steps, one on each line<textarea className="field" value={steps} maxLength={16_000} placeholder={'Boil the spaghetti for 9 minutes.\nFry the onion.'} onChange={event => setSteps(event.target.value)} /></label>
      <div className="add-bar">
        <label className="label grow">Minutes<input className="field" inputMode="numeric" value={time} maxLength={4} onChange={event => setTime(event.target.value.replace(/\D/g, ''))} /></label>
        <label className="label grow">Serves<input className="field" inputMode="numeric" value={serves} maxLength={2} onChange={event => setServes(event.target.value.replace(/\D/g, ''))} /></label>
      </div>
      <div><p className="label" style={{ marginBottom: 6 }}>Kind</p><Chips wrap label="Kind" options={kinds} value={course} onChange={setCourse} /></div>
      {problem && <p role="alert"><strong>{problem}</strong></p>}
      <button className="button wide">Save recipe</button>
      {refused && <button type="button" className="link danger" onClick={() => { discard(refused.id); go('/app/recipes', true); }}>Throw it away</button>}
      {recipe && <button type="button" className="link danger" onClick={() => setRemoving(true)}>Delete this recipe</button>}
    </form>
    {removing && <Sheet title="Delete it?" onClose={() => setRemoving(false)}><div className="stack">
      <p>{title} goes for everyone in your kitchen, and off your plan. This can’t be undone.</p>
      <button className="button wide" onClick={() => { act({ type: 'dropRecipe', id: draft.id }); go('/app/recipes', true); say('Deleted.'); }}>Delete recipe</button>
    </div></Sheet>}
  </>;
}
