import { mkdirSync } from 'node:fs';
import type { PoolClient } from 'pg';

export interface Queryable {
  query<Row>(text: string, params?: unknown[]): Promise<Row[]>;
  /** Runs several statements at once, for migrations. */
  script(text: string): Promise<void>;
}

export interface Database extends Queryable {
  transaction<Result>(work: (tx: Queryable) => Promise<Result>): Promise<Result>;
  /** Set when this connection belongs to one request, which closes it once the answer is ready. */
  close?: () => Promise<void>;
}

async function postgres(connectionString: string, ownedByRequest = false): Promise<Database> {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString, max: ownedByRequest ? 1 : 5, idleTimeoutMillis: 10_000 });
  // A dropped idle connection is replaced on the next query, and must not stop the server.
  pool.on('error', error => { if (!ownedByRequest) console.error('Idle database connection lost:', error.message); });
  const direct: Queryable = {
    query: async <Row>(text: string, params?: unknown[]) => (await pool.query(text, params)).rows as Row[],
    script: async text => { await pool.query(text); },
  };
  // One connection runs one query at a time, so calls made together inside a transaction wait their turn.
  const inOrder = (client: PoolClient): Queryable => {
    let last: Promise<unknown> = Promise.resolve();
    const next = <Result>(run: () => Promise<Result>): Promise<Result> => {
      const result = last.then(run);
      last = result.catch(() => undefined);
      return result;
    };
    return {
      query: <Row>(text: string, params?: unknown[]) => next(async () => (await client.query(text, params)).rows as Row[]),
      script: text => next(async () => { await client.query(text); }),
    };
  };
  return {
    ...direct,
    ...(ownedByRequest && { close: () => pool.end() }),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const result = await work(inOrder(client));
        await client.query('commit');
        return result;
      } catch (error) {
        await client.query('rollback');
        throw error;
      } finally {
        client.release();
      }
    },
  };
}

/** PGlite is Postgres compiled to run inside Node, so a fresh checkout needs no database server. */
export async function embedded(folder?: string): Promise<Database> {
  const { PGlite } = await import('@electric-sql/pglite');
  if (folder) mkdirSync(/* turbopackIgnore: true */ folder, { recursive: true });
  const lite = await PGlite.create(folder);
  const wrap = (client: { query: typeof lite.query; exec: typeof lite.exec }): Queryable => ({
    query: async <Row>(text: string, params?: unknown[]) => (await client.query<Row>(text, params)).rows,
    script: async text => { await client.exec(text); },
  });
  return { ...wrap(lite), transaction: work => lite.transaction(tx => work(wrap(tx as unknown as typeof lite))) };
}

const store = globalThis as typeof globalThis & { ruskDatabase?: Promise<Database> };

/** The request Cloudflare is serving, or undefined on any other host. The adapter keeps it under this symbol. */
interface Worker { env: { DATABASE_URL?: string } }
export const worker = () => (globalThis as { [key: symbol]: Worker | undefined })[Symbol.for('__cloudflare-context__')];

/** A Worker can't use a connection that another request opened, so there each request gets its own. */
async function forOneRequest({ env }: Worker): Promise<Database> {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set. Add it as a Worker secret.');
  return postgres(env.DATABASE_URL, true);
}

export function getDb(): Promise<Database> {
  const request = worker();
  if (request) return forOneRequest(request);
  store.ruskDatabase ??= connect().catch(error => {
    store.ruskDatabase = undefined;
    throw error;
  });
  return store.ruskDatabase;
}

async function connect(): Promise<Database> {
  const url = process.env.DATABASE_URL;
  if (url) return postgres(url);
  if (process.env.VERCEL) throw new Error('DATABASE_URL is not set.');
  const { migrate } = await import('./migrations.ts');
  const db = await embedded(process.env.RUSK_DATA_DIR ?? '.data/postgres');
  await migrate(db);
  return db;
}
