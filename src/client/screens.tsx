'use client';
import { useMemo, useState } from 'react';
import { ingredient, searchIngredients } from '../domain/catalogue.ts';
import { addDays, dayLabel, daysBetween, shortDate, weekday, weekdayNames, type Day } from '../domain/dates.ts';
import { aisles } from '../domain/groceries.ts';
import { match, rank, reason, suits, type Match } from '../domain/rank.ts';
import { keepsForMonths, placesFor } from '../domain/shelf.ts';
import type { PantryItem, Place, Recipe } from '../domain/types.ts';
import { AddFood, newId } from './add-food.tsx';
import { Chips, DayDot, Icon, minutes, photoOf, Sheet, Stepper, Thumb, UseByDot } from './parts.tsx';
import { A } from './route.tsx';
import { act, ask, say, useKitchen } from './store.ts';

const longDate = (day: Day) => `${weekdayNames[weekday(day)]}, ${shortDate(day)}`;

function useRanked(maxMinutes?: number | null): Match[] {
  const { recipes, pantry, today, preferences, cooked } = useKitchen();
  return useMemo(() => rank(recipes, {
    pantry, today, preferences: maxMinutes === undefined ? preferences : { ...preferences, maxMinutes },
    recent: cooked.filter(meal => daysBetween(meal.day, today) < 10).map(meal => meal.recipeId),
  }), [recipes, pantry, today, preferences, cooked, maxMinutes]);
}

export function Facts({ recipe }: { recipe: Recipe }) {
  return <p className="facts">{minutes(recipe) && <span>{minutes(recipe)}</span>}{recipe.serves && <span>Serves {recipe.serves}</span>}{recipe.cuisine && <span>{recipe.cuisine}</span>}</p>;
}

function Uses({ result, today }: { result: Match; today: Day }) {
  const { uses, missing } = result;
  return <ul className="labels">
    {uses.slice(0, 5).map(item => <li key={item.id}><UseByDot useBy={item.useBy} today={today} />{item.name}</li>)}
    {missing.slice(0, 4).map(id => <li key={id} className="buy">Buy {ingredient(id)?.name.toLowerCase() ?? id}</li>)}
    {missing.length > 4 && <li className="buy">{missing.length - 4} more to buy</li>}
  </ul>;
}

const speeds = [['any', 'Any time'], ['20', '20 min'], ['30', '30 min'], ['45', '45 min']] as const;

export function Tonight() {
  const { today, pantry, plan, recipes, preferences, cooked } = useKitchen();
  const [speed, setSpeed] = useState<(typeof speeds)[number][0]>('any');
  const [skipped, setSkipped] = useState<string[]>([]);
  const ranked = useRanked(speed === 'any' ? preferences.maxMinutes : Number(speed));
  const planned = plan.find(meal => meal.day === today);
  const book = useMemo(() => new Map(recipes.map(recipe => [recipe.id, recipe])), [recipes]);
  const plannedRecipe = planned && book.get(planned.recipeId);
  const options = ranked.filter(result => !skipped.includes(result.recipe.id));
  const showPlan = planned && plannedRecipe && speed === 'any' && !skipped.includes(plannedRecipe.id);
  const pick = showPlan ? match(plannedRecipe, pantry, today) : options[0];
  const others = options.filter(result => result.recipe.id !== pick?.recipe.id).slice(0, 4);
  // A dinner counts whether or not it was planned. A cake doesn't.
  const done = cooked.filter(meal => meal.day === today).map(meal => book.get(meal.recipeId)).find(recipe => recipe && !['breakfast', 'side', 'sweet'].includes(recipe.course));
  const tomorrow = book.get(plan.find(meal => meal.day === addDays(today, 1))?.recipeId ?? '');
  const next = tomorrow ? match(tomorrow, pantry, today) : ranked.find(result => result.recipe.id !== done?.id);
  const soon = pantry.filter(item => item.useBy && daysBetween(today, item.useBy) <= 2);

  return <>
    <header className="top">
      <div className="today"><DayDot day={today} /><div><strong>{longDate(today)}</strong><span className="soft small">{soon.length ? `${soon.length} ${soon.length === 1 ? 'thing' : 'things'} to use by ${dayLabel(addDays(today, 2), today)}` : 'Nothing is about to go'}</span></div></div>
      <A className="icon-button" href="/app/settings" aria-label="Settings"><Icon name="settings" /></A>
    </header>

    {done ? <section className="blank-note">
      <h1>Dinner’s done.</h1><p>You made {done.title} tonight.</p>
    </section> : null}
    {done && next && <section className="section"><h2>{plan.some(meal => meal.day === addDays(today, 1)) ? 'Tomorrow' : 'An idea for tomorrow'}</h2><ul className="list"><RecipeRow result={next} today={today} /></ul></section>}
    {done && soon.length > 0 && <section className="section"><h2>Still to use up</h2><ul className="list">{soon.map(item => <li key={item.id}><A className="item" href="/app/kitchen"><UseByDot useBy={item.useBy} today={today} /><span className="grow"><span className="name">{item.name}</span></span><span className="side">{dayLabel(item.useBy!, today)}</span></A></li>)}</ul></section>}
    {!done && <>
      <Chips label="How long you have" options={speeds} value={speed} onChange={value => { setSpeed(value); setSkipped([]); }} />
      {pick ? <article className="pick">
        {photoOf(pick.recipe) && <A href={`/app/recipes/${pick.recipe.id}`} tabIndex={-1} aria-hidden="true"><img className="photo" src={photoOf(pick.recipe)!} alt="" /></A>}
        <div className="body">
          <h1><A href={`/app/recipes/${pick.recipe.id}`}>{pick.recipe.title}</A></h1>
          <p className="why">{showPlan && 'Planned for tonight. '}{reason(pick, today)}</p>
          <Uses result={pick} today={today} />
          <div className="actions">
            <A className="button" href={`/app/recipes/${pick.recipe.id}`}>{minutes(pick.recipe) ? `Make this, ${minutes(pick.recipe)!.toLowerCase()}` : 'Make this'}</A>
            <button className="button plain" onClick={() => setSkipped(ids => [...ids, pick.recipe.id])}>Skip</button>
          </div>
        </div>
      </article> : recipes.length > 0 && <div className="blank-note" style={{ marginTop: 14 }}>
        <h2>{skipped.length ? 'That’s everything that fits.' : 'Nothing fits those limits.'}</h2>
        <p>{skipped.length ? 'Start again from the top, or give it more time.' : 'Try a longer time, or change what you avoid in settings.'}</p>
        <button className="button" onClick={() => { setSkipped([]); setSpeed('any'); }}>Start again</button>
      </div>}
      {others.length > 0 && <section className="section"><h2>Or one of these</h2><ul className="list">{others.map(result => <RecipeRow key={result.recipe.id} result={result} today={today} />)}</ul></section>}
    </>}
  </>;
}

function RecipeRow({ result, today, onPick }: { result: Match; today: Day; onPick?: () => void }) {
  const inside = <><Thumb recipe={result.recipe} /><span className="grow"><span className="name">{result.recipe.title}</span><span className="soft small">{[minutes(result.recipe), result.uses.length ? reason(result, today) : null].filter(Boolean).join('. ')}</span></span></>;
  return <li>{onPick ? <button className="item" onClick={onPick}>{inside}</button> : <A className="item" href={`/app/recipes/${result.recipe.id}`}>{inside}</A>}</li>;
}

const places: readonly (readonly [Place | 'all', string])[] = [['all', 'Everything'], ['fridge', 'Fridge'], ['freezer', 'Freezer'], ['cupboard', 'Cupboard']];

export function Kitchen() {
  const { pantry, today, tally } = useKitchen();
  const [place, setPlace] = useState<Place | 'all'>('all');
  const [adding, setAdding] = useState<'type' | 'scan' | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const items = pantry.filter(item => place === 'all' || item.place === place);
  const groups = [...Map.groupBy(items, item => {
    if (!item.useBy) return keepsForMonths(item.ingredientId, item.place) ? 'Keeps for months' : 'No use-by day';
    const left = daysBetween(today, item.useBy);
    return left < 0 ? 'Past its day' : left < 7 ? dayLabel(item.useBy, today) : 'After this week';
  })];
  const current = pantry.find(item => item.id === open);
  return <>
    <header className="top"><h1>Kitchen</h1></header>
    <div className="add-bar">
      <button className="field" onClick={() => setAdding('type')}><Icon name="add" /> Add food</button>
      <button className="button plain" aria-label="Scan a barcode" onClick={() => setAdding('scan')}><Icon name="scan" /></button>
    </div>
    <div style={{ marginTop: 12 }}><Chips label="Where it’s kept" options={places} value={place} onChange={setPlace} /></div>
    {!items.length && <div className="blank-note use-group"><h2>{pantry.length ? 'Nothing kept here.' : 'Your kitchen is empty.'}</h2><p>Add a few things you have. Rusk works out when each one should be eaten.</p><button className="button" onClick={() => setAdding('type')}>Add food</button></div>}
    {groups.map(([name, group]) => <section className="use-group" key={name}>
      <h2>{name}</h2>
      <ul className="list">{group.map(item => <li key={item.id}><button className="item" onClick={() => setOpen(item.id)}>
        <UseByDot useBy={item.useBy} today={today} />
        <span className="grow"><span className="name">{item.name}</span>{item.amount && <span className="soft small">{item.amount}</span>}</span>
        <span className="side">{item.useBy && daysBetween(today, item.useBy) < 0 ? <span className="over-text">{dayLabel(item.useBy, today)}</span> : item.useBy && daysBetween(today, item.useBy) >= 7 ? shortDate(item.useBy) : place === 'all' && item.place !== 'fridge' ? places.find(([id]) => id === item.place)![1] : null}</span>
      </button></li>)}</ul>
    </section>)}
    {tally.used + tally.tossed > 0 && <p className="section soft">In the last 30 days you ate {tally.used} {tally.used === 1 ? 'thing' : 'things'} and threw away {tally.tossed}.</p>}
    {adding && <AddFood scan={adding === 'scan'} onClose={() => setAdding(null)} />}
    {current && <FoodSheet item={current} today={today} onClose={() => setOpen(null)} />}
  </>;
}

function FoodSheet({ item, today, onClose }: { item: PantryItem; today: Day; onClose: () => void }) {
  const [amount, setAmount] = useState(item.amount ?? '');
  const left = item.useBy ? daysBetween(today, item.useBy) : null;
  const suited = placesFor(ingredient(item.ingredientId));
  function remove(outcome: 'used' | 'tossed' | null) {
    act({ type: 'removeFood', id: item.id, outcome });
    onClose();
  }
  return <Sheet title={item.name} onClose={onClose}>
    <div className="stack">
      <p className="row"><UseByDot useBy={item.useBy} today={today} />{left === null ? 'No use-by day.' : left < 0 ? 'Past its day. Look, smell, and decide.' : `Use by ${left < 7 ? dayLabel(item.useBy!, today).replace(/^T(oday|omorrow)/, 't$1') : shortDate(item.useBy!)}.`}</p>
      <div className="add-bar"><button className="button grow" onClick={() => remove('used')}>Ate it</button><button className="button plain grow" onClick={() => remove('tossed')}>Threw it away</button></div>
      <div><p className="label" style={{ marginBottom: 6 }}>Kept in</p>
        <Chips wrap label="Kept in" options={places.filter(([id]) => id !== 'all' && (suited.includes(id) || id === item.place)) as [Place, string][]} value={item.place} onChange={place => act({ type: 'editFood', id: item.id, change: { place } })} /></div>
      <label className="label">Use by<input className="field" type="date" value={item.useBy ?? ''} onChange={event => act({ type: 'editFood', id: item.id, change: { useBy: event.target.value || null } })} /></label>
      <label className="label">How much<input className="field" value={amount} maxLength={40} placeholder="Half a bag" onChange={event => setAmount(event.target.value)} onBlur={() => { if (amount.trim() !== (item.amount ?? '')) act({ type: 'editFood', id: item.id, change: { amount: amount.trim() || null } }); }} /></label>
      <button className="link danger" onClick={() => remove(null)}>Added by mistake, remove it</button>
    </div>
  </Sheet>;
}

export function Week() {
  const { today, plan, pantry, recipes, preferences } = useKitchen();
  const [open, setOpen] = useState<Day | null>(null);
  const [swapping, setSwapping] = useState<Day | null>(null);
  const [busy, setBusy] = useState(false);
  const days = Array.from({ length: 7 }, (_, index) => addDays(today, index));
  const book = useMemo(() => new Map(recipes.map(recipe => [recipe.id, recipe])), [recipes]);
  const meals = new Map(plan.map(meal => [meal.day, meal]));
  const free = days.filter(day => !meals.has(day)).length;
  const meal = open ? meals.get(open) : undefined;
  const recipe = meal && book.get(meal.recipeId);
  return <>
    <header className="top"><h1>This week</h1></header>
    <ul className="week">{days.map(day => {
      const entry = meals.get(day);
      const dish = entry && book.get(entry.recipeId);
      const uses = dish ? match(dish, pantry, today).uses.filter(item => item.useBy && item.useBy >= day && daysBetween(today, item.useBy) < 7) : [];
      return <li key={day} className={entry?.cooked ? 'done' : undefined}><button className="item" onClick={() => entry ? setOpen(day) : setSwapping(day)}>
        <DayDot day={day} />
        <span className="grow"><span className="soft small">{day === today ? 'Tonight' : weekdayNames[weekday(day)]}</span>
          <span className="name">{dish ? dish.title : 'Pick a dinner'}</span>
          {entry?.cooked ? <span className="soft small">Cooked</span> : uses.length > 0 && <span className="soft small">Uses the {uses.slice(0, 2).map(item => item.name.toLowerCase()).join(' and ')}</span>}</span>
        {dish ? <Thumb recipe={dish} /> : <Icon name="add" />}
      </button></li>;
    })}</ul>
    {free > 0 && <button className="button wide" style={{ marginTop: 14 }} disabled={busy} onClick={async () => { setBusy(true); await ask('POST', '/kitchen/plan/fill', { days: 7 }); setBusy(false); }}>{busy ? 'Planning…' : free === 7 ? 'Plan the week for me' : `Fill the other ${free === 1 ? 'day' : `${free} days`}`}</button>}
    <p className="soft small" style={{ marginTop: 12 }}>Food that goes off first gets cooked first. What’s missing goes on your shopping list.</p>
    {open && meal && recipe && !swapping && <Sheet title={recipe.title} onClose={() => setOpen(null)}>
      <div className="stack">
        <Facts recipe={recipe} />
        <div className="between"><span className="label">Cooking for</span><Stepper label="Cooking for" value={meal.serves} onChange={serves => act({ type: 'plan', day: open, recipeId: recipe.id, serves })} /></div>
        <A className="button wide" href={`/app/recipes/${recipe.id}`}>Open the recipe</A>
        <div className="add-bar"><button className="button plain grow" onClick={() => setSwapping(open)}>Swap it</button><button className="button plain grow" onClick={() => { act({ type: 'unplan', day: open }); setOpen(null); }}>Clear the day</button></div>
      </div>
    </Sheet>}
    {swapping && <PickDinner day={swapping} serves={meals.get(swapping)?.serves ?? preferences.serves} onClose={() => { setSwapping(null); setOpen(null); }} />}
  </>;
}

function PickDinner({ day, serves, onClose }: { day: Day; serves: number; onClose: () => void }) {
  const { plan, today } = useKitchen();
  const [text, setText] = useState('');
  const query = text.trim().toLowerCase();
  const options = useRanked().filter(result => !plan.some(meal => meal.recipeId === result.recipe.id) && result.recipe.title.toLowerCase().includes(query));
  return <Sheet title={`Dinner for ${day === today ? 'tonight' : weekdayNames[weekday(day)]}`} onClose={onClose}>
    <div className="stack">
      <div className="search"><Icon name="search" size={21} /><input className="field" value={text} onChange={event => setText(event.target.value)} placeholder="Search dinners" aria-label="Search dinners" /></div>
      <ul className="list">{options.slice(0, 15).map(result => <RecipeRow key={result.recipe.id} result={result} today={today} onPick={() => { act({ type: 'plan', day, recipeId: result.recipe.id, serves }); onClose(); }} />)}</ul>
      {!options.length && <p className="soft">No dinner by that name fits your settings.</p>}
    </div>
  </Sheet>;
}

export function Shop() {
  const { groceries, plan, today } = useKitchen();
  const [text, setText] = useState('');
  const got = groceries.filter(item => item.got).length;
  const groups = aisles.map(aisle => ({ ...aisle, items: groceries.filter(item => (ingredient(item.ingredientId)?.aisle ?? 'other') === aisle.id) })).filter(aisle => aisle.items.length);
  const dinners = plan.filter(meal => meal.day >= today && !meal.cooked).length;
  const hints = text.trim().length > 1 ? searchIngredients(text, 4) : [];
  function add(name: string) {
    act({ type: 'addGrocery', id: newId(), name });
    setText('');
  }
  return <>
    <header className="top"><h1>Shopping</h1>{groceries.length > 0 && <span className="soft">{got} of {groceries.length}</span>}</header>
    <form className="add-bar" onSubmit={event => { event.preventDefault(); if (text.trim()) add(text.trim()); }}>
      <input className="field" value={text} onChange={event => setText(event.target.value)} placeholder="Add something" aria-label="Add to the list" maxLength={80} autoComplete="off" enterKeyHint="done" />
      <button className="button" disabled={!text.trim()}>Add</button>
    </form>
    {hints.length > 0 && <div style={{ marginTop: 10 }}><div className="chips">{hints.map(item => <button className="chip" key={item.id} onClick={() => add(item.name)}>{item.name}</button>)}</div></div>}
    {!groceries.length && <div className="blank-note use-group"><h2>Nothing to buy.</h2><p>{dinners ? 'You have everything for the dinners you planned.' : 'Plan some dinners and what’s missing shows up here.'}</p>{!dinners && <A className="button" href="/app/week">Plan the week</A>}</div>}
    {groups.map(aisle => <section className="use-group" key={aisle.id}><h2>{aisle.name}</h2><ul className="list">{aisle.items.map(item => <li key={item.id} className="row">
      <button className="item" role="checkbox" aria-checked={item.got} onClick={() => act({ type: 'tick', id: item.id, got: !item.got })}>
        <span className="tick"><Icon name="done" size={18} /></span><span className="grow"><span className="name">{item.name}</span></span>{item.amount && <span className="side">{item.amount}</span>}
      </button>
      <button className="icon-button soft" aria-label={`Remove ${item.name}`} onClick={() => act({ type: 'removeGrocery', id: item.id })}><Icon name="close" size={18} /></button>
    </li>)}</ul></section>)}
    {got > 0 && <div className="sticky"><button className="button" onClick={() => { act({ type: 'putAway' }); say(`${got} ${got === 1 ? 'thing' : 'things'} put away with a use-by day.`); }}>Put {got} {got === 1 ? 'thing' : 'things'} away</button></div>}
  </>;
}

const courses = [['all', 'All'], ['ready', 'Nothing to buy'], ['saved', 'Saved'], ['own', 'Yours'], ['dinner', 'Dinners'], ['soup', 'Soups'], ['light', 'Light'], ['breakfast', 'Breakfast'], ['side', 'Sides'], ['sweet', 'Sweet']] as const;

export function Recipes() {
  const { recipes, pantry, today, preferences, saved, unsaved } = useKitchen();
  const [text, setText] = useState('');
  const [show, setShow] = useState<(typeof courses)[number][0]>('all');
  const [limit, setLimit] = useState(30);
  const found = useMemo(() => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    // Your own recipes always show under Yours, even one Rusk can't check against your diet.
    return recipes.filter(recipe => show === 'own' ? recipe.own : suits(recipe, preferences))
      .map(recipe => match(recipe, pantry, today))
      .filter(({ recipe, missing }) => (show === 'all' || show === 'own' || (show === 'saved' ? saved.includes(recipe.id) : show === 'ready' ? !missing.length : recipe.course === show)) &&
        words.every(word => `${recipe.title} ${recipe.cuisine ?? ''} ${recipe.lines.map(line => line.raw).join(' ')}`.toLowerCase().includes(word)))
      .sort((a, b) => b.score - a.score);
  }, [recipes, pantry, today, preferences, saved, show, text]);
  return <>
    <header className="top"><h1>Recipes</h1><A className="button plain" href="/app/recipes/new"><Icon name="add" size={19} />Add yours</A></header>
    {unsaved.length > 0 && <p style={{ margin: '12px 0' }}>“{unsaved[0]!.title}” wasn’t saved. <A className="link" href="/app/recipes/new">Finish it</A></p>}
    <div className="search"><Icon name="search" size={21} /><input className="field" type="search" value={text} onChange={event => setText(event.target.value)} placeholder="A dish or an ingredient" aria-label="Search recipes" /></div>
    <div style={{ margin: '12px 0' }}><Chips label="Show" options={courses} value={show} onChange={value => { setShow(value); setLimit(30); }} /></div>
    {found.length > 0 ? <ul className="list">{found.slice(0, limit).map(result => <RecipeRow key={result.recipe.id} result={result} today={today} />)}</ul>
      : recipes.length > 0 && <div className="blank-note"><h2>No match.</h2><p>{show === 'saved' ? 'Save a recipe and it waits for you here.' : show === 'own' && !text ? 'Add a recipe you already cook, and Rusk plans with it too.' : 'Try one ingredient, or a different group.'}</p></div>}
    {found.length > limit && <button className="button plain wide" style={{ marginTop: 12 }} onClick={() => setLimit(limit + 30)}>Show more</button>}
  </>;
}
