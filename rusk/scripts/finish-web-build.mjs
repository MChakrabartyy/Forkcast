import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const output = fileURLToPath(new URL('../dist/', import.meta.url));
const worker = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8');
const indexPath = join(output, 'index.html');
const index = await readFile(indexPath, 'utf8');

await writeFile(indexPath, index.replace('</body>', `<script>
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js').catch(error => {
        console.warn('Rusk could not prepare offline access.', error);
      });
    });
  }
</script>\n</body>`));

const files = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && !entry.name.endsWith('.map') && entry.name !== 'service-worker.js')
  .map(entry => relative(output, join(entry.parentPath, entry.name)))
  .sort();
const revision = createHash('sha256').update(worker);
for (const file of files) {
  revision.update(file);
  revision.update(await readFile(join(output, file)));
}

const paths = files.map(file => encodeURI('/' + file).replace(/[?#]/g, encodeURIComponent));
const settings = `const revision = ${JSON.stringify(revision.digest('hex').slice(0, 16))};\n` +
  `const appFiles = ${JSON.stringify(paths)};\n`;
await writeFile(join(output, 'service-worker.js'), settings + worker);
