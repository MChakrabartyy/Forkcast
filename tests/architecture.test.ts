import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { draw, linksIn, notes, read } from '../scripts/map.ts';
import { tools } from '../src/server/tools.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const folder = join(root, 'docs/architecture');

test.each(notes())('%s only points at things that exist', file => {
  const missing = linksIn(file).filter(link => !existsSync(join(folder, link)));
  const paths = [...read(file).matchAll(/`((?:src|cloudflare|data|db|public|scripts)\/[\w./[\]-]+)`/g)].map(match => match[1]!);
  expect([...missing, ...paths.filter(path => !existsSync(join(root, path)))]).toEqual([]);
  // A link to a heading has to name a heading that is there.
  for (const [, target, heading] of read(file).matchAll(/\]\(([^)#\s:]+)#([^)]+)\)/g)) {
    const headings = [...readFileSync(join(folder, dirname(file), target!), 'utf8').matchAll(/^#+ (.+)$/gm)].map(match => match[1]!.toLowerCase().replace(/[^\w -]/g, '').replace(/ /g, '-'));
    expect(headings).toContain(heading);
  }
});

test('the map shows the notes and links as they are now', () => {
  // Positions can differ by a hair between machines, so only what is drawn is compared.
  const shown = (svg: string) => [...svg.matchAll(/data-link="[^"]+"|r="[\d.]+" fill="[^"]+"|>[^<\n]+<\/text>/g)].map(match => match[0]);
  for (const [theme, svg] of Object.entries(draw())) {
    expect(shown(readFileSync(join(folder, `map-${theme}.svg`), 'utf8')), 'Run npm run map').toEqual(shown(svg));
  }
});

test('the notes count the tools an assistant gets', () => {
  expect(tools).toHaveLength(14);
  expect(tools.filter(tool => !tool.kitchen)).toHaveLength(4);
});
