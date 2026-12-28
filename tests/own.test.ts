import { randomUUID } from 'node:crypto';
import { createServer, type AddressInfo } from 'node:net';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { apply, toRequest } from '../src/client/actions.ts';
import { addDays } from '../src/domain/dates.ts';
import { noRoom, room, splitLines, toDraft, toRecipe, type Draft } from '../src/domain/own.ts';
import { parseLine } from '../src/domain/parse.ts';
import { suits } from '../src/domain/rank.ts';
import { calendar } from '../src/server/calendar.ts';
import { embedded, type Database } from '../src/server/db.ts';
import { guardedFetch, importRecipe, privateAddress, publicUrl, readMinutes, readRecipe } from '../src/server/import.ts';
import * as kitchens from '../src/server/kitchens.ts';
import { migrate } from '../src/server/migrations.ts';
import { ownRecipe } from '../src/server/schemas.ts';

const today = '2026-12-24';
const draft = (change: Partial<Draft> = {}): Draft => ({
  id: randomUUID(), title: 'Gran’s spinach pasta', course: 'dinner', minutes: 20, serves: 4,
  ingredients: ['400 g pasta', '200 g spinach', '100 ml cream'], steps: ['Boil the pasta for 9 minutes.', 'Stir it all together.'], source: null, ...change,
});

test('prices a blog prints beside its ingredients are left out, and nothing else is', async () => {
  const { withoutPrice } = await import('../src/server/import.ts');
  expect(withoutPrice('½ lb penne pasta (uncooked, $0.49*)')).toBe('½ lb penne pasta (uncooked)');
  expect(withoutPrice('1 yellow onion (small dice, (1.5 cups) $0.78)')).toBe('1 yellow onion (small dice, (1.5 cups))');
  expect(withoutPrice('1 Tbsp olive oil ($0.18)')).toBe('1 Tbsp olive oil');
  expect(withoutPrice('4 oz fresh spinach ($0.79***)')).toBe('4 oz fresh spinach');
  expect(withoutPrice('2 eggs (large)')).toBe('2 eggs (large)');
  // Pages come from strangers. None of these may hold up the server.
  const start = performance.now();
  for (const text of [',', ' ', '(', '$', '$1', '*', ', $1']) {
    withoutPrice(text.repeat(1_000_000));
    for (let i = 0; i < 5_000; i++) withoutPrice(text.repeat(Math.floor(300 / text.length)));
  }
  expect(performance.now() - start).toBeLessThan(1_500);
});

test('garlic is counted in cloves once, and a whole head is not a clove', () => {
  expect(parseLine('2 garlic cloves (minced)')).toMatchObject({ qty: 2, unit: 'clove', rest: 'garlic (minced)' });
  expect(parseLine('2 chopped cloves of garlic')).toMatchObject({ qty: 2, unit: 'clove', rest: 'chopped garlic' });
  expect(parseLine('1 whole garlic head')).toMatchObject({ qty: 1, unit: 'piece', rest: 'whole garlic head' });
});

describe('reading an own recipe', () => {
  test('counts every food on a crowded line, so a diet filter can’t be fooled', () => {
    const recipe = toRecipe(draft({ ingredients: ['Flour, eggs and milk', 'Peas with bacon'] }));
    expect(recipe.contains).toEqual(expect.arrayContaining(['gluten', 'egg', 'dairy', 'meat']));
    expect(suits(recipe, { diet: 'vegetarian', avoid: [] })).toBe(false);
    expect(suits(recipe, { diet: 'anything', avoid: ['egg'] })).toBe(false);
  });
  test('an ingredient Rusk can’t read never passes a diet filter', () => {
    const recipe = toRecipe(draft({ ingredients: ['400 g pasta', '1 sachet of zorblax'] }));
    expect(recipe.known).toBe(false);
    expect(suits(recipe, { diet: 'vegan', avoid: [] })).toBe(false);
  });
  test('comes back out as it was typed', () => {
    const typed = draft();
    expect(toDraft(toRecipe(typed))).toEqual(typed);
  });
  test('drops bullets and step numbers, but not amounts', () => {
    expect(splitLines('- 2 eggs\n• 1.5 cups milk\n\n1. Beat them.\n2) Fry.\nStep 3: Eat.\n10 potatoes')).toEqual(['2 eggs', '1.5 cups milk', 'Beat them.', 'Fry.', 'Eat.', '10 potatoes']);
  });
  test('stock with a choice of flavours is stock, not raw chicken', () => {
    for (const line of ['1 quart chicken or veggie stock', '2 cups chicken or beef broth', 'Beef or chicken stock']) expect(parseLine(line).item).toBe('broth');
    expect(parseLine('1 lb chicken breasts or skirt steak').item).toBe('chicken-breast');
  });
});

describe('in a kitchen', () => {
  let db: Database;
  let id: string;
  const look = () => kitchens.snapshot(db, id, today);
  beforeAll(async () => { db = await embedded(); await migrate(db); }, 30_000);
  beforeEach(async () => { id = await kitchens.createKitchen(db, 'Test'); });

  test('is planned, shopped for, put in the calendar and cooked like any other', async () => {
    const mine = draft();
    await kitchens.keepRecipe(db, id, today, mine);
    await kitchens.keepRecipe(db, id, today, mine);
    expect((await look()).own.map(recipe => recipe.title)).toEqual([mine.title]);
    await kitchens.planMeal(db, id, today, today, mine.id, 2);
    expect((await look()).groceries.map(item => [item.ingredientId, item.amount])).toEqual(expect.arrayContaining([['spinach', expect.any(String)], ['pasta', expect.any(String)]]));
    expect(calendar(await look(), 'https://rusk.test')).toContain('Gran’s spinach pasta');
    await kitchens.saveRecipe(db, id, mine.id, true);
    await kitchens.markCooked(db, id, today, { recipeId: mine.id, finished: [] });
    const state = await look();
    expect([state.plan[0]!.cooked, state.saved, state.cooked[0]!.recipeId]).toEqual([true, [mine.id], mine.id]);
  });
  test('changing it changes the shopping list, and deleting it clears the plan', async () => {
    const mine = draft();
    await kitchens.keepRecipe(db, id, today, mine);
    await kitchens.planMeal(db, id, today, today, mine.id);
    await kitchens.keepRecipe(db, id, today, { ...mine, ingredients: ['2 leeks'] });
    expect((await look()).groceries.map(item => item.ingredientId)).toEqual(['leeks']);
    await kitchens.dropRecipe(db, id, today, mine.id);
    await kitchens.dropRecipe(db, id, today, mine.id);
    expect(await look()).toMatchObject({ own: [], plan: [], groceries: [] });
  });
  test('stays private: another kitchen can’t see, plan, replace or delete it', async () => {
    const mine = draft();
    await kitchens.keepRecipe(db, id, today, mine);
    const other = await kitchens.createKitchen(db, 'Next door');
    expect((await kitchens.snapshot(db, other, today)).own).toEqual([]);
    await expect(kitchens.planMeal(db, other, today, today, mine.id)).rejects.toMatchObject({ status: 404 });
    await expect(kitchens.markCooked(db, other, today, { recipeId: mine.id, finished: [] })).rejects.toMatchObject({ status: 404 });
    await expect(kitchens.saveRecipe(db, other, mine.id, true)).rejects.toMatchObject({ status: 404 });
    await expect(kitchens.keepRecipe(db, other, today, { ...mine, title: 'Stolen' })).rejects.toMatchObject({ status: 409 });
    await kitchens.dropRecipe(db, other, today, mine.id);
    expect((await look()).own[0]!.title).toBe(mine.title);
  });
  test('a kitchen holds a limited number, and a full one still opens', async () => {
    for (let index = 0; index < kitchens.most.recipes; index += 1) await kitchens.keepRecipe(db, id, today, draft());
    await expect(kitchens.keepRecipe(db, id, today, draft())).rejects.toMatchObject({ status: 409 });
    expect((await look()).own).toHaveLength(kitchens.most.recipes);
  });
  test('the phone says there is no room before the server has to', () => {
    const own = Array.from({ length: room.recipes }, () => toRecipe(draft()));
    expect(noRoom(own, draft())).toMatch(/holds up to 100/);
    expect(noRoom(own, { ...draft(), id: own[0]!.id })).toBeNull();
    const long = Array.from({ length: 25 }, () => toRecipe(draft({ steps: Array(8).fill('x'.repeat(1450)) })));
    expect(noRoom(long, draft())).toMatch(/all the room/);
  });
  test('stops before very long recipes can slow every answer down', async () => {
    const long = () => draft({ ingredients: Array.from({ length: 60 }, () => `1 cup ${'chopped onions and '.repeat(9)}`) });
    let kept = 0;
    await expect((async () => { for (; kept < 60; kept += 1) await kitchens.keepRecipe(db, id, today, long()); })()).rejects.toMatchObject({ status: 409 });
    const { own } = await look();
    expect(own).toHaveLength(kept);
    expect(JSON.stringify(own).length).toBeLessThan(1_000_000);
  });
  test('the phone shows the same thing before the server answers, and twice is once', async () => {
    const mine = draft();
    const action = { type: 'keepRecipe', draft: mine } as const;
    const before = await look();
    const shown = apply(apply(before, action, today), action, today);
    const { body, path } = toRequest(action);
    expect(path).toBe(`/kitchen/recipes/${mine.id}`);
    await kitchens.keepRecipe(db, id, today, { ...ownRecipe.parse(body), id: mine.id });
    expect(shown.own).toEqual((await look()).own);
    const planned = apply(shown, { type: 'plan', day: addDays(today, 1), recipeId: mine.id }, today);
    expect(apply(planned, { type: 'dropRecipe', id: mine.id }, today)).toMatchObject({ own: [], plan: [] });
  });
  test('refuses an empty or oversized recipe, and a link that isn’t a web page', () => {
    const good = { title: 'Soup', ingredients: ['1 leek'], steps: ['Boil it.'] };
    expect(ownRecipe.safeParse(good).success).toBe(true);
    for (const bad of [{ ...good, steps: [] }, { ...good, ingredients: [] }, { ...good, source: 'javascript:alert(1)' }, { ...good, steps: Array(40).fill('x'.repeat(1500)) }]) expect(ownRecipe.safeParse(bad).success).toBe(false);
  });
});

describe('reading a link', () => {
  const page = (data: unknown) => `<html><script type="application/ld+json">${typeof data === 'string' ? data : JSON.stringify(data)}</script></html>`;
  const html = (body: string, headers = {}) => new Response(body, { headers: { 'content-type': 'text/html', ...headers } });
  const soup = { '@type': ['Recipe'], name: 'Leek &amp; potato soup', recipeIngredient: ['2 leeks', '<b>&frac12;</b> onion'], totalTime: 'PT1H5M', recipeYield: ['4', '4 servings'],
    recipeInstructions: [{ '@type': 'HowToSection', name: 'Soup', itemListElement: [{ '@type': 'HowToStep', text: 'Chop.' }, { '@type': 'HowToStep', text: 'Boil &#39;til soft.' }] }] };

  test('finds the recipe however the site nests it', () => {
    const want = { title: 'Leek & potato soup', minutes: 65, serves: 4, ingredients: ['2 leeks', '½ onion'], steps: ['Chop.', 'Boil \'til soft.'] };
    for (const data of [soup, [soup], { '@graph': [{ '@type': 'WebSite' }, soup] }, { '@type': 'WebPage', mainEntity: soup }]) expect(readRecipe(page(data), 'https://a.com/x')).toMatchObject(want);
    expect(readRecipe(page('{ broken') + page(soup), 'https://a.com/x')).toMatchObject(want);
    expect(readRecipe(page({ ...soup, recipeInstructions: '<p>Chop.</p><p>Boil.</p>' }), 'https://a.com/x').steps).toEqual(['Chop.', 'Boil.']);
    expect(() => readRecipe('<html>No recipe</html>', 'https://a.com')).toThrow(/couldn’t find a recipe/);
  });
  test('reads lengths of time', () => expect(['PT45M', 'P0DT1H30M', 'PT2H', 'soon', 'PT0M', null].map(readMinutes)).toEqual([45, 90, 120, null, null, null]));
  test('only opens public web addresses', () => {
    for (const bad of ['http://localhost/x', 'https://127.0.0.1/', 'https://2130706433/', 'https://0x7f.1/', 'https://[::1]/', 'https://10.0.0.1./', 'https://a.com:8080/', 'https://me:pw@a.com/', 'file:///etc/passwd', 'ftp://a.com/', 'https://db.internal/', 'https://metadata/', 'nonsense']) {
      expect(() => publicUrl(bad), bad).toThrow(/full link/);
    }
    expect(publicUrl('http://www.example.org/soup#top').href).toBe('https://www.example.org/soup');
    for (const address of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '2002:7f00:1::']) expect(privateAddress(address), address).toBe(true);
    for (const address of ['93.184.216.34', '172.32.0.1', '2606:4700::1111']) expect(privateAddress(address), address).toBe(false);
  });
  test('checks every redirect', async () => {
    const calls: string[] = [];
    const to = (location: string) => async (url: string) => { calls.push(url); return new Response(null, { status: 302, headers: { location } }); };
    await expect(importRecipe('https://a.com/x', to('http://169.254.169.254/latest'))).rejects.toThrow(/full link/);
    expect(calls).toEqual(['https://a.com/x']);
    await expect(importRecipe('https://a.com/x', to('/again'))).rejects.toMatchObject({ status: 422 });
    expect(calls).toHaveLength(5);
  });
  test('never connects to a name that leads to a private address', async () => {
    let connections = 0;
    const server = createServer(socket => { connections += 1; socket.destroy(); });
    await new Promise<void>(ready => { server.listen(0, '127.0.0.1', ready); });
    const { port } = server.address() as AddressInfo;
    await expect(guardedFetch(`https://localhost:${port}/`, { headers: {}, redirect: 'manual', signal: AbortSignal.timeout(3000) })).rejects.toThrow(/not a public address/);
    server.close();
    expect(connections).toBe(0);
  });
  test('keeps every step and ingredient of a long recipe, so the form can say it is too long', () => {
    const long = readRecipe(page({ ...soup, recipeIngredient: Array(70).fill('1 leek'), recipeInstructions: [...Array(45).fill('Stir.'), 'x'.repeat(2000)] }), 'https://a.com/x');
    expect([long.ingredients.length, long.steps.length, long.steps.at(-1)!.length]).toEqual([70, 46, 2000]);
    expect(ownRecipe.safeParse(long).success).toBe(false);
    expect(() => readRecipe(page({ ...soup, recipeInstructions: 'x'.repeat(70_000) }), 'https://a.com/x')).toThrow(/too long/);
  });
  test('gives up politely on closed, wrong and endless pages', async () => {
    await expect(importRecipe('https://a.com/x', async () => new Response('no', { status: 403 }))).rejects.toMatchObject({ code: 'closed' });
    await expect(importRecipe('https://a.com/x', async () => new Response('{}', { headers: { 'content-type': 'application/json' } }))).rejects.toMatchObject({ code: 'closed' });
    let sent = 0;
    const endless = new ReadableStream({ pull(stream) { sent += 1; stream.enqueue(new Uint8Array(500_000)); } });
    await expect(importRecipe('https://a.com/x', async () => new Response(endless, { headers: { 'content-type': 'text/html' } }))).rejects.toMatchObject({ code: 'unreadable' });
    expect(sent).toBeLessThan(12);
    expect((await importRecipe('https://a.com/x', async () => html(page(soup)))).source).toBe('https://a.com/x');
  });
});
