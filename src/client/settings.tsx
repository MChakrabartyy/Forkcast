'use client';
import { useEffect, useState } from 'react';
import type { Preferences } from '../domain/types.ts';
import { Chips, Icon, Sheet, Stepper } from './parts.tsx';
import { back } from './route.tsx';
import { act, forget, say, send, useKitchen } from './store.ts';

export const dietNames = [['anything', 'Anything'], ['pescatarian', 'Pescatarian'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan']] as const;
export const avoidNames = [['gluten', 'Gluten'], ['dairy', 'Dairy'], ['egg', 'Egg'], ['nut', 'Nuts'], ['fish', 'Fish'], ['shellfish', 'Shellfish'], ['soy', 'Soy'], ['sesame', 'Sesame'], ['pork', 'Pork'], ['alcohol', 'Alcohol']] as const;
export const avoidNote = 'Rusk reads allergens from the ingredient list, so it can miss one. If an allergy is serious, check every label yourself.';

interface KeyRow { id: string; kind: 'api' | 'feed' | 'recovery'; label: string; createdAt: string }
interface Fresh { kind: 'invite' | 'recovery' | 'api' | 'feed'; key: string }

const freshText = {
  invite: ['Invite someone', 'Works once, for the next 24 hours. They open Rusk and choose “Join a kitchen”, or you send the link.'],
  recovery: ['Recovery key', 'Keep this somewhere safe. It opens your kitchen on a new phone. Rusk can’t show it again.'],
  api: ['API key', 'It can read and change this kitchen. Rusk can’t show it again.'],
  feed: ['Calendar link', 'In your calendar app, add a calendar by URL and paste this. Anyone with the link can see your dinners.'],
} as const;

export function Settings() {
  const { kitchen, preferences } = useKitchen();
  const [name, setName] = useState(kitchen.name);
  const [keys, setKeys] = useState<KeyRow[]>([]);
  const [fresh, setFresh] = useState<Fresh | null>(null);
  const [leaving, setLeaving] = useState<'leave' | 'delete' | null>(null);
  const change = (next: Partial<Preferences>) => act({ type: 'kitchen', preferences: next });
  const loadKeys = () => send<{ keys: KeyRow[] }>('GET', '/kitchen/keys').then(data => setKeys(data.keys), () => undefined);
  useEffect(() => { void loadKeys(); }, []);

  async function make(kind: Fresh['kind']) {
    try {
      setFresh(await send<Fresh>('POST', '/kitchen/keys', { kind }));
      void loadKeys();
    } catch (error) { say((error as Error).message); }
  }
  async function revoke(id: string) {
    try {
      await send('DELETE', `/kitchen/keys/${id}`);
      await loadKeys();
    } catch (error) { say((error as Error).message); }
  }
  const has = (kind: KeyRow['kind']) => keys.some(key => key.kind === kind);
  const shown = fresh && (fresh.kind === 'invite' ? `${location.origin}/app/join#${fresh.key}` : fresh.kind === 'feed' ? `${location.origin}/api/v1/calendar/${fresh.key}.ics` : fresh.key);

  return <>
    <header className="top"><button className="icon-button" aria-label="Back" onClick={() => back()}><Icon name="back" /></button></header>
    <h1>Settings</h1>
    <section className="section stack">
      <h2>How you eat</h2>
      <div className="between"><span className="label">Cooking for</span><Stepper label="Cooking for" value={preferences.serves} onChange={serves => change({ serves })} /></div>
      <div><p className="label" style={{ marginBottom: 6 }}>Diet</p><Chips wrap label="Diet" options={dietNames} value={preferences.diet} onChange={diet => change({ diet })} /></div>
      <div><p className="label" style={{ marginBottom: 6 }}>Leave out</p><Chips wrap label="Leave out" options={avoidNames} value={preferences.avoid as (typeof avoidNames)[number][0][]}
        onChange={flag => change({ avoid: preferences.avoid.includes(flag) ? preferences.avoid.filter(entry => entry !== flag) : [...preferences.avoid, flag] })} />
        <p className="soft small" style={{ marginTop: 8 }}>{avoidNote}</p></div>
      <div><p className="label" style={{ marginBottom: 6 }}>Longest dinner</p><Chips wrap label="Longest dinner" options={[['0', 'No limit'], ['30', '30 min'], ['45', '45 min'], ['60', '1 hour']] as const} value={String(preferences.maxMinutes ?? 0) as '0'} onChange={value => change({ maxMinutes: Number(value) || null })} /></div>
      <div><p className="label" style={{ marginBottom: 6 }}>Measures</p><Chips wrap label="Measures" options={[['us', 'Cups and ounces'], ['metric', 'Grams and milliliters']] as const} value={preferences.units} onChange={units => change({ units })} /></div>
    </section>
    <section className="section">
      <h2>Your kitchen</h2>
      <label className="label">Name<input className="field" value={name} maxLength={60} onChange={event => setName(event.target.value)} onBlur={() => { if (name.trim() && name.trim() !== kitchen.name) act({ type: 'kitchen', name: name.trim() }); else setName(kitchen.name); }} /></label>
      <ul className="list" style={{ marginTop: 14 }}>
        <li><button className="item" onClick={() => make('invite')}><span className="grow"><span className="name">Invite someone</span><span className="soft small">Share one fridge, plan and shopping list</span></span><Icon name="next" /></button></li>
        <li><button className="item" onClick={() => make('recovery')}><span className="grow"><span className="name">{has('recovery') ? 'Make a new recovery key' : 'Get a recovery key'}</span><span className="soft small">{has('recovery') ? 'The old one stops working' : 'The only way back in if you lose this phone'}</span></span><Icon name="next" /></button></li>
        <li><button className="item" onClick={() => make('feed')}><span className="grow"><span className="name">{has('feed') ? 'Make a new calendar link' : 'Add dinners to your calendar'}</span><span className="soft small">{has('feed') ? 'The old link stops working' : 'Google, Apple and Outlook all work'}</span></span><Icon name="next" /></button></li>
        <li><button className="item" onClick={() => make('api')}><span className="grow"><span className="name">Make an API key</span><span className="soft small">For your own scripts and AI assistants</span></span><Icon name="next" /></button></li>
      </ul>
      {keys.some(key => key.kind !== 'recovery') && <ul className="list" style={{ marginTop: 14 }}>{keys.filter(key => key.kind !== 'recovery').map(key => <li key={key.id} className="item">
        <span className="grow"><span className="name">{key.kind === 'api' ? 'API key' : 'Calendar link'}</span><span className="soft small">Made {new Date(key.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span></span>
        <button className="link" onClick={() => revoke(key.id)}>Turn off</button>
      </li>)}</ul>}
    </section>
    <section className="section"><h2>Leaving</h2><div className="stack">
      <button className="button plain" onClick={() => setLeaving('leave')}>Leave on this phone</button>
      <button className="button plain danger" onClick={() => setLeaving('delete')}>Delete this kitchen</button>
    </div></section>
    <p className="section soft small"><a href="/about">Where the recipes and dates come from</a></p>

    {fresh && shown && <Sheet title={freshText[fresh.kind][0]} onClose={() => setFresh(null)}><div className="stack">
      <p className={fresh.kind === 'invite' ? 'code' : 'code long'}>{fresh.kind === 'feed' ? shown : fresh.key}</p>
      <p className="soft">{freshText[fresh.kind][1]}</p>
      <button className="button wide" onClick={async () => {
        try {
          if (fresh.kind === 'invite' && navigator.share) await navigator.share({ title: 'Join my kitchen on Rusk', url: shown });
          else { await navigator.clipboard.writeText(shown); say('Copied.'); setFresh(null); }
        } catch { /* The person closed the share sheet, or copying is blocked and the text is on screen. */ }
      }}>{fresh.kind === 'invite' ? 'Send the link' : 'Copy'}</button>
    </div></Sheet>}
    {leaving && <Sheet title={leaving === 'leave' ? 'Leave on this phone?' : 'Delete this kitchen?'} onClose={() => setLeaving(null)}><div className="stack">
      <p>{leaving === 'leave' ? has('recovery') ? 'Your recovery key gets you back in.' : 'You have no recovery key. Unless someone else shares this kitchen, you won’t get back in.' : 'The food, plans and list are deleted for everyone who shares it. This can’t be undone.'}</p>
      <button className="button wide" onClick={async () => {
        try {
          await (leaving === 'leave' ? send('POST', '/kitchen/leave') : send('DELETE', '/kitchen'));
          forget();
          history.replaceState(null, '', '/app');
          dispatchEvent(new Event('rusk:go'));
        } catch (error) { say((error as Error).message); }
      }}>{leaving === 'leave' ? 'Leave' : 'Delete it for everyone'}</button>
      <button className="button plain wide" onClick={() => setLeaving(null)}>Keep it</button>
    </div></Sheet>}
  </>;
}
