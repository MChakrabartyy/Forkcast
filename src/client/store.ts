'use client';
import { useMemo, useSyncExternalStore } from 'react';
import { toDay, type Day } from '../domain/dates.ts';
import type { Draft } from '../domain/own.ts';
import type { Recipe } from '../domain/types.ts';
import type { Snapshot } from '../server/kitchens.ts';
import { apply, toRequest, type Action } from './actions.ts';

export class RequestError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function send<Result>(method: string, path: string, body?: unknown, day: Day = toDay(new Date())): Promise<Result> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method, headers: { 'x-rusk-day': day, ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new RequestError(0, 'You’re offline. Try again when you have signal.');
  }
  if (response.status === 204) return undefined as Result;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new RequestError(response.status, data?.error?.message ?? 'Something broke on our side. Try again in a moment.');
  return data as Result;
}

interface Waiting { action: Action; day: Day }

export interface State {
  status: 'loading' | 'none' | 'ready' | 'unreachable';
  kitchen: Snapshot | null;
  recipes: Recipe[];
  today: Day;
  /** Changes made here that the server hasn't taken yet. */
  waiting: number;
  offline: boolean;
  /** Recipes the server refused. The text is kept so nobody has to type it again. */
  unsaved: Draft[];
  notice: string | null;
}

const saveKey = 'rusk.kitchen.v1';
let base: Snapshot | null = null;
let queue: Waiting[] = [];
let unsaved: Draft[] = [];
let state: State = { status: 'loading', kitchen: null, recipes: [], today: '2026-01-01', waiting: 0, offline: false, unsaved: [], notice: null };
const listeners = new Set<() => void>();
let sending: Promise<void> | null = null;
let started = false;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

function set(change: Partial<State>) {
  state = { ...state, ...change };
  for (const listener of listeners) listener();
}

function show(change: Partial<State> = {}) {
  const kitchen = base && queue.reduce((view, entry) => apply(view, entry.action, entry.day), base);
  try {
    if (base) localStorage.setItem(saveKey, JSON.stringify({ base, queue, unsaved }));
    else localStorage.removeItem(saveKey);
  } catch { /* A full or blocked store only costs offline use. */ }
  set({ kitchen, waiting: queue.length, unsaved, ...change });
}

export function say(notice: string) {
  clearTimeout(noticeTimer);
  set({ notice });
  noticeTimer = setTimeout(() => set({ notice: null }), 4500);
}

async function sendQueue() {
  while (base && queue[0]) {
    const entry = queue[0];
    const { method, path, body } = toRequest(entry.action);
    try {
      const next = await send<Snapshot>(method, path, body, entry.day);
      if (queue[0] !== entry) return;
      base = next;
      queue = queue.slice(1);
      show({ offline: false });
    } catch (error) {
      const failed = error as RequestError;
      if (failed.status === 401) return forget();
      // No signal or a server fault: keep the change and try again later.
      if (!failed.status || failed.status >= 500 || failed.status === 429) return set({ offline: true });
      queue = queue.slice(1);
      const { action } = entry;
      const kept = action.type === 'keepRecipe' && !queue.some(({ action: later }) => later.type === 'keepRecipe' && later.draft.id === action.draft.id);
      if (kept) unsaved = [...unsaved.filter(draft => draft.id !== action.draft.id), action.draft];
      show();
      say(kept ? `${failed.message} Your text is kept under Recipes.` : failed.message);
    }
  }
}

function flush(): Promise<void> {
  sending ??= sendQueue().finally(() => { sending = null; });
  return sending;
}

export function act(action: Action) {
  queue = [...queue, { action, day: state.today }];
  if (action.type === 'keepRecipe') unsaved = unsaved.filter(draft => draft.id !== action.draft.id);
  show();
  void flush();
}

/** For changes only the server can work out. Waits for the queue so nothing is overwritten. */
export async function ask(method: string, path: string, body?: unknown): Promise<boolean> {
  await flush();
  if (queue.length) {
    say('You’re offline. This one needs signal.');
    return false;
  }
  try {
    accept(await send<Snapshot>(method, path, body, state.today));
    return true;
  } catch (error) {
    say((error as Error).message);
    return false;
  }
}

/** Throws away the text of a recipe that was refused. */
export function discard(id: string) {
  unsaved = unsaved.filter(draft => draft.id !== id);
  show();
}

export function accept(next: Snapshot) {
  base = next;
  show({ status: 'ready', offline: false });
}

export function forget() {
  base = null;
  queue = [];
  unsaved = [];
  show({ status: 'none' });
}

async function refresh() {
  const today = toDay(new Date());
  if (today !== state.today) set({ today });
  if (queue.length) return flush();
  if (state.status === 'none') return;
  try {
    const next = await send<Snapshot>('GET', '/kitchen', undefined, today);
    if (!queue.length) accept(next);
  } catch (error) {
    const { status } = error as RequestError;
    if (status === 401) forget();
    else set({ offline: true, status: base ? 'ready' : 'unreachable' });
  }
}

async function loadRecipes() {
  try {
    set({ recipes: (await send<{ recipes: Recipe[] }>('GET', '/recipes?limit=500')).recipes });
  } catch {
    setTimeout(loadRecipes, 5000);
  }
}

export function start() {
  if (started) return;
  started = true;
  set({ today: toDay(new Date()) });
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey) ?? 'null') as { base: Snapshot; queue: Waiting[]; unsaved?: Draft[] } | null;
    if (saved) {
      // A copy saved by an older version has no recipes of its own.
      base = { ...saved.base, own: saved.base.own ?? [] };
      queue = saved.queue;
      unsaved = saved.unsaved ?? [];
      show({ status: 'ready' });
    }
  } catch { /* Start from the server instead. */ }
  void refresh();
  void loadRecipes();
  addEventListener('online', () => void refresh());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void refresh(); });
  setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, 120_000);
  setInterval(() => { if (state.offline) void refresh(); }, 15_000);
}

export function retry() {
  set({ status: 'loading' });
  void refresh();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
const initial = state;
export const useStore = () => useSyncExternalStore(subscribe, () => state, () => initial);

/** For screens drawn only once a kitchen is open. */
export function useKitchen() {
  const { kitchen, ...app } = useStore();
  if (!kitchen) throw new Error('No kitchen is open.');
  const recipes = useMemo(() => [...kitchen.own, ...app.recipes], [kitchen.own, app.recipes]);
  return { ...app, ...kitchen, recipes };
}
