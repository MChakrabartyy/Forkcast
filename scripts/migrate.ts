// Applies database migrations to DATABASE_URL. Runs before each production build.
import { getDb } from '../src/server/db.ts';
import { migrate } from '../src/server/migrations.ts';

if (!process.env.DATABASE_URL) {
  console.log('DATABASE_URL is not set, so there is nothing to migrate.');
  process.exit(0);
}
const applied = await migrate(await getDb());
console.log(applied.length ? `Applied ${applied.join(', ')}` : 'Database is up to date.');
process.exit(0);
