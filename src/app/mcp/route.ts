import { getDb } from '@/server/db';
import { serveMcp } from '@/server/mcp';

const serve = (request: Request) => serveMcp(request, getDb);

export { serve as DELETE, serve as GET, serve as POST };
