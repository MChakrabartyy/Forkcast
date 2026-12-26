import { randomUUID } from 'node:crypto';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { addDays } from '../src/domain/dates.ts';
import { embedded, type Database } from '../src/server/db.ts';
import { findKitchen, issueKey, redeem } from '../src/server/keys.ts';
import * as kitchens from '../src/server/kitchens.ts';
import { limit } from '../src/server/limits.ts';
import { migrate } from '../src/server/migrations.ts';

const today = '2026-12-24';
let db: Database;
let id: string;
const look = () => kitchens.snapshot(db, id, today);
const add = (...names: string[]) => kitchens.addFood(db, id, today, names.map(name => ({ id: randomUUID(), name })));

beforeAll(async () => {
  db = await embedded();
  await migrate(db);
}, 30_000);
beforeEach(async () => { id = await kitchens.createKitchen(db, 'Test kitchen'); });

test('migrations run once', async () => expect(await migrate(db)).toEqual([]));

describe('pantry', () => {
  test('dates new food from its storage life and can be replayed safely', async () => {
    const food = { id: randomUUID(), name: 'baby spinach' };
    await kitchens.addFood(db, id, today, [food]);
    await kitchens.addFood(db, id, today, [food]);
    const { pantry } = await look();
    expect(pantry).toHaveLength(1);
    expect(pantry[0]).toMatchObject({ ingredientId: 'spinach', place: 'fridge', useBy: addDays(today, 3) });
  });
  test('freezing food takes it off the clock', async () => {
    await add('Chicken breast');
    const [item] = (await look()).pantry;
    await kitchens.updateFood(db, id, today, item!.id, { place: 'freezer' });
    expect((await look()).pantry[0]!.useBy).toBeNull();
  });
  test('one kitchen can never touch another', async () => {
    await add('Milk');
    const [item] = (await look()).pantry;
    const other = await kitchens.createKitchen(db, 'Next door');
    await expect(kitchens.updateFood(db, other, today, item!.id, { name: 'Mine' })).rejects.toThrow();
    await kitchens.removeFood(db, other, today, item!.id, 'tossed');
    expect((await look()).pantry).toHaveLength(1);
    expect((await kitchens.snapshot(db, other, today)).tally.tossed).toBe(0);
  });
});

describe('week and shopping', () => {
  test('a planned dinner puts what is missing on the list', async () => {
    await add('eggs');
    await kitchens.planMeal(db, id, today, today, 'carbonara', 4);
    const names = (await look()).groceries.map(item => item.ingredientId);
    expect(names.length).toBeGreaterThan(0);
    expect(names).not.toContain('eggs');
    await kitchens.unplanMeal(db, id, today, today);
    expect((await look()).groceries).toEqual([]);
  });
  test('ticks and removals survive a change to the plan', async () => {
    await kitchens.planMeal(db, id, today, today, 'carbonara', 4);
    const [first, second] = (await look()).groceries;
    await kitchens.tickGrocery(db, id, first!.id, true);
    await kitchens.removeGrocery(db, id, second!.id);
    await kitchens.planMeal(db, id, today, addDays(today, 1), 'greek-salad', 2);
    const after = (await look()).groceries;
    expect(after.find(item => item.id === first!.id)?.got).toBe(true);
    expect(after.some(item => item.id === second!.id)).toBe(false);
  });
  test('putting shopping away dates it and clears the list', async () => {
    await kitchens.addGrocery(db, id, { id: randomUUID(), name: 'Milk' });
    await kitchens.addGrocery(db, id, { id: randomUUID(), name: 'Birthday candles' });
    for (const item of (await look()).groceries) await kitchens.tickGrocery(db, id, item.id, true);
    expect(await kitchens.putAway(db, id, today)).toBe(2);
    const state = await look();
    expect(state.groceries).toEqual([]);
    expect(state.pantry.find(item => item.name === 'Milk')?.useBy).toBe(addDays(today, 7));
  });
  test('filling the week keeps what is there and only fills the gaps', async () => {
    await kitchens.planMeal(db, id, today, addDays(today, 2), 'shakshouka');
    expect(await kitchens.fillWeek(db, id, today, 5)).toBe(4);
    expect(await kitchens.fillWeek(db, id, today, 5)).toBe(0);
    expect((await look()).plan.find(meal => meal.day === addDays(today, 2))?.recipeId).toBe('shakshouka');
  });
  test('two phones filling the week at once plan it once', async () => {
    await Promise.all([kitchens.fillWeek(db, id, today, 4), kitchens.fillWeek(db, id, today, 4)]);
    expect((await look()).plan).toHaveLength(4);
  });
});

test('cooking logs the meal, clears finished food and keeps leftovers', async () => {
  await add('eggs', 'onions');
  await kitchens.planMeal(db, id, today, today, 'shakshouka');
  const eggs = (await look()).pantry.find(item => item.ingredientId === 'eggs')!;
  await kitchens.markCooked(db, id, today, { recipeId: 'shakshouka', finished: [eggs.id], leftovers: { id: randomUUID(), portions: 2 } });
  const state = await look();
  expect(state.pantry.map(item => item.ingredientId).sort()).toEqual(['leftovers', 'onions']);
  expect(state.pantry.find(item => item.ingredientId === 'leftovers')).toMatchObject({ amount: '2 portions', useBy: addDays(today, 3) });
  expect(state.plan[0]!.cooked).toBe(true);
  expect(state.tally).toEqual({ used: 1, tossed: 0 });
  expect(state.cooked).toEqual([{ recipeId: 'shakshouka', day: today }]);
});

describe('keys', () => {
  test('an invite works once, however it is typed', async () => {
    const code = await issueKey(db, id, 'invite');
    expect(await redeem(db, ` ${code.toLowerCase().replace('-', ' ')} `)).toBe(id);
    await expect(redeem(db, code)).rejects.toMatchObject({ status: 404 });
  });
  test('a recovery key keeps working and is not a login', async () => {
    const key = await issueKey(db, id, 'recovery');
    expect(await redeem(db, key)).toBe(id);
    expect(await redeem(db, key)).toBe(id);
    expect(await findKitchen(db, key, ['session', 'api'])).toBeNull();
  });
  test('expired sessions are refused, and nothing is stored in the clear', async () => {
    const key = await issueKey(db, id, 'session');
    expect(await findKitchen(db, key, ['session'])).toBe(id);
    expect(JSON.stringify(await db.query('select * from access_keys'))).not.toContain(key);
    await db.query(`update access_keys set expires_at = now() - interval '1 minute' where kitchen_id = $1`, [id]);
    expect(await findKitchen(db, key, ['session'])).toBeNull();
  });
});

test('the rate limit counts per bucket', async () => {
  for (let index = 0; index < 3; index++) await limit(db, 'a', 3, 15);
  await expect(limit(db, 'a', 3, 15)).rejects.toMatchObject({ status: 429 });
  await limit(db, 'b', 3, 15);
});
