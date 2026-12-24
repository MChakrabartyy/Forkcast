import { json, open, publicCache } from '@/server/http';
import { openApi } from '@/server/reference';

export const GET = open(({ url }) => json(openApi(url.origin), { headers: publicCache }));
