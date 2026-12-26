import { randomUUID } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import { apply } from '../src/client/actions.ts';
import { keepsForMonths } from '../src/domain/shelf.ts';
import { readProduct, validBarcode } from '../src/server/products.ts';
import { food } from '../src/server/schemas.ts';

// Names and categories as Open Food Facts returned them on 2026-12-26.
const read = (product_name: string, ...tags: string[]) => readProduct('3017620422003', { product_name, categories_tags: tags.map(tag => `en:${tag}`) })!;

describe('which food a scanned product is', () => {
  test.each([
    ['Whole Milk', ['milks-liquid-and-powder', 'milks', 'whole-milks'], 'milk'],
    ['Season Boneless Sardines in 100% Olive Oil', ['canned-sardines', 'sardines-in-oil', 'sardines-in-olive-oil'], 'sardines'],
    ['Organic Diced Tomatoes', ['plant-based-foods-and-beverages', 'canned-tomatoes', 'Diced-tomatoes'], 'canned-tomatoes'],
    ['baby spinach', ['vegetable-based-foods-and-beverages', 'fresh-vegetables', 'spinachs', 'fresh-spinachs'], 'spinach'],
    ['Tomato Ketchup', ['ketchup', 'tomato-ketchup', 'Groceries'], 'ketchup'],
    ['Creamy Peanut Butter', ['sweet-spreads', 'nut-butters', 'creamy-peanut-butters', 'peanut-butters'], 'peanut-butter'],
  ])('%s is known', (name, tags, id) => expect(read(name, ...tags).ingredientId).toBe(id));

  test.each([
    ['Nutella', ['hazelnut-spreads', 'cocoa-and-hazelnuts-spreads', 'confectionary-based-spreads']],
    ['vanilla bean ice cream', ['ice-creams-and-sorbets', 'ice-creams', 'ice-cream-tubs']],
    ['Mandarin Orange Chicken', ['chicken-and-its-products', 'poultries', 'chickens']],
    ['Breaded Chicken Tenderloin Breasts', ['breaded-chicken', 'breaded-meat-cutlets', 'breaded-chicken-cutlets']],
    ['Rice Pudding', ['desserts', 'puddings', 'rice-puddings']],
    ['Beanz in a rich tomato sauce', ['baked-beans-in-tomato-sauce', 'canned-legumes', 'canned-common-beans']],
    ['Peanut Butter creamy', ['canned-legumes', 'canned-common-beans', 'canned-white-beans']],
    ['Pineapple Chunks', ['canned-fruits-in-juice', 'canned-pineapples', 'canned-pineapples-in-juice']],
  ])('%s is left unknown', (name, tags) => expect(read(name, ...tags).ingredientId).toBeNull());

  test('puts frozen and tinned things where they belong', () => {
    expect(read('Duchess potatoes', 'potatoes', 'frozen-duchesse-potatoes').place).toBe('freezer');
    expect(read('Canned Corn', 'canned-corn').place).toBe('cupboard');
    expect(read('Whole Milk', 'milks').place).toBeNull();
  });
});

test('an unknown product is not guessed again from its name, on the phone or the server', () => {
  const input = { id: randomUUID(), name: 'Rice Pudding', ingredientId: null };
  expect(food.parse(input)).toHaveProperty('ingredientId', null);
  const empty = { pantry: [] } as unknown as Parameters<typeof apply>[0];
  expect(apply(empty, { type: 'addFood', foods: [input] }, '2026-12-26').pantry[0]).toMatchObject({ ingredientId: null, useBy: null });
});

test('only food we know is said to keep for months', () => {
  expect(keepsForMonths('rice', 'cupboard')).toBe(true);
  expect(keepsForMonths('chicken-breast', 'fridge')).toBe(false);
  expect(keepsForMonths(null, 'fridge')).toBe(false);
});

test('drops the EU estimated sign from a size', () => {
  expect(readProduct('3017620422003', { product_name: 'Nutella', quantity: '400 g e' })?.size).toBe('400 g');
  expect(readProduct('3017620422003', { product_name: 'Cake', quantity: '1 cake' })?.size).toBe('1 cake');
});

test('barcodes need a correct check digit', () => {
  expect(validBarcode('3017620422003')).toBe(true);
  expect(validBarcode('3017620422004')).toBe(false);
  expect(validBarcode('0000000000000')).toBe(false);
});
