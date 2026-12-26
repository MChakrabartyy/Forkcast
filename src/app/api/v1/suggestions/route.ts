import { body, json, open } from '@/server/http';
import { suggest } from '@/server/schemas';
import { suggestDinners } from '@/server/suggest';

export const POST = open(async ({ request, today }) =>
  json(suggestDinners(await body(request, suggest), today), { headers: { 'Access-Control-Allow-Origin': '*' } }));

export const OPTIONS = () => new Response(null, {
  status: 204,
  headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type, x-rusk-day' },
});
