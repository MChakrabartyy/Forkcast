import { json, open } from '@/server/http';

/** Says that the server answers. It leaves the database asleep, or anyone checking could use up its free hours. */
export const GET = open(() => json({ ok: true }));
