import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const output = new URL('.vercel/output/', root);
const product = new URL('functions/api/product.func/', output);

// Rebuild the deployable output while leaving the CLI's project link in place.
await rm(output, { recursive: true, force: true });
await mkdir(new URL('api/', product), { recursive: true });
await mkdir(new URL('src/', product), { recursive: true });
await cp(new URL('dist/', root), new URL('static/', output), { recursive: true });
await cp(new URL('api/product.js', root), new URL('api/product.js', product));
await cp(new URL('src/barcode.cjs', root), new URL('src/barcode.cjs', product));
await writeFile(new URL('package.json', product), JSON.stringify({ type: 'commonjs' }, null, 2));
await writeFile(new URL('.vc-config.json', product), JSON.stringify({
  runtime: 'nodejs22.x',
  handler: 'api/product.js',
  launcherType: 'Nodejs',
  maxDuration: 12,
}, null, 2));

await writeFile(new URL('config.json', output), JSON.stringify({
  version: 3,
  routes: [
    {
      src: '/(service-worker\\.js|index\\.html|manifest\\.json)?',
      headers: { 'cache-control': 'public, max-age=0, must-revalidate' },
      continue: true,
    },
    { handle: 'filesystem' },
  ],
}, null, 2));
