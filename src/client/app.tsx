'use client';
import { useEffect, useMemo } from 'react';
import { Cook, RecipeScreen } from './cooking.tsx';
import { EditRecipe } from './own-recipe.tsx';
import { Mark } from './mark.tsx';
import { Icon } from './parts.tsx';
import { A, usePath } from './route.tsx';
import { Kitchen, Recipes, Shop, Tonight, Week } from './screens.tsx';
import { Settings } from './settings.tsx';
import { Join, Start } from './start.tsx';
import { retry, start, useStore } from './store.ts';

const tabs = [
  { path: '/app', name: 'Tonight', icon: 'tonight', screen: Tonight }, { path: '/app/kitchen', name: 'Kitchen', icon: 'kitchen', screen: Kitchen },
  { path: '/app/week', name: 'Week', icon: 'week', screen: Week }, { path: '/app/shop', name: 'Shopping', icon: 'shop', screen: Shop },
  { path: '/app/recipes', name: 'Recipes', icon: 'recipes', screen: Recipes },
] as const;

export function App() {
  const path = usePath()?.replace(/(.)\/$/, '$1');
  const { status, kitchen, recipes, waiting, offline, notice } = useStore();
  useEffect(() => {
    start();
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') void navigator.serviceWorker.register('/sw.js');
  }, []);
  const toBuy = useMemo(() => kitchen?.groceries.filter(item => !item.got).length ?? 0, [kitchen]);

  if (path === '/app/join') return <Join />;
  if (!path || status === 'loading') return <main className="app bare"><header className="top"><Mark /></header><p className="unseen" role="status">Opening your kitchen</p></main>;
  if (status === 'unreachable') return <main className="app bare"><header className="top"><Mark /></header><h1>Can’t reach your kitchen.</h1><p className="lead">Check your signal and try again.</p><button className="button section" onClick={retry}>Try again</button></main>;
  if (status === 'none' || !kitchen) return <Start />;

  const [, id, part] = path.match(/^\/app\/recipes\/([^/]+)(\/cook|\/edit)?$/) ?? [];
  const recipe = id ? kitchen.own.find(entry => entry.id === id) ?? recipes.find(entry => entry.id === id) : undefined;
  if (recipe && part === '/cook') return <Cook key={recipe.id} recipe={recipe} />;
  const tab = tabs.find(entry => entry.path === path);
  const Screen = tab?.screen;
  return <>
    <main className="app">
      {offline && <p className="offline" role="status">{waiting ? `Offline. ${waiting} ${waiting === 1 ? 'change is' : 'changes are'} saved here and will send later.` : 'Offline. This is your last copy.'}</p>}
      {Screen ? <Screen /> : path === '/app/settings' ? <Settings /> : id === 'new' ? <EditRecipe key="new" /> : recipe?.own && part === '/edit' ? <EditRecipe key={recipe.id} recipe={recipe} /> : recipe ? <RecipeScreen key={recipe.id} recipe={recipe} />
        : id && !recipes.length ? null : <div className="blank-note"><h1>Not here.</h1><p>That page isn’t part of Rusk.</p><A className="button" href="/app">Back to tonight</A></div>}
    </main>
    <nav className="tabs" aria-label="Main">{tabs.map(entry => <A key={entry.path} href={entry.path} aria-current={entry.path === path ? 'page' : undefined}>
      <span className="mark"><Icon name={entry.icon} />{entry.icon === 'shop' && toBuy > 0 && <span className="count">{toBuy}<span className="unseen"> to buy</span></span>}</span>{entry.name}
    </A>)}</nav>
    {notice && <p className="notice" role="status">{notice}</p>}
  </>;
}
