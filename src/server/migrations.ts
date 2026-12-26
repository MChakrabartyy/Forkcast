import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Database } from './db.ts';

/** Applies each file in db/migrations once, in name order. */
export async function migrate(db: Database, folder = join(/* turbopackIgnore: true */ process.cwd(), 'db/migrations')): Promise<string[]> {
  await db.query('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())');
  const done = new Set((await db.query<{ name: string }>('select name from schema_migrations')).map(row => row.name));
  const applied: string[] = [];
  for (const name of readdirSync(/* turbopackIgnore: true */ folder).filter(file => file.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    await db.transaction(async tx => {
      await tx.script(readFileSync(join(/* turbopackIgnore: true */ folder, name), 'utf8'));
      await tx.query('insert into schema_migrations (name) values ($1)', [name]);
    });
    applied.push(name);
  }
  return applied;
}
