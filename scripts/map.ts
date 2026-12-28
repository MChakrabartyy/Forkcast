// Draws docs/architecture/map-*.svg from the links between the notes, in the style of Obsidian's graph view.
// Usage: npm run map
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = fileURLToPath(new URL('../docs/architecture', import.meta.url));
/** The index links to everything and the flows retell it, so neither says anything about the structure. */
const leftOut = ['README.md', 'flows.md'];
const [width, height] = [1200, 860];

interface Dot { file: string; title: string; layer: number; links: number; x: number; y: number }

export const notes = () => readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.md')).sort();
export const read = (file: string) => readFileSync(join(folder, file), 'utf8');

/** Every link in a note to another file in the repository, relative to the notes' folder. */
export function linksIn(file: string): string[] {
  return [...read(file).matchAll(/\]\((?!https?:|#)([^)#\s]+)(?:#[^)]*)?\)/g)].map(link => normalize(join(dirname(file), link[1]!)));
}

function graph() {
  // The headings of the index sort the notes into layers.
  const layers: { name: string; files: string[] }[] = [];
  for (const line of read('README.md').split('\n')) {
    const heading = line.match(/^\*\*(.+)\*\*$/)?.[1];
    const file = line.match(/^- \[.+\]\((.+)\)$/)?.[1];
    if (heading) layers.push({ name: heading, files: [] });
    else if (file) layers.at(-1)!.files.push(file);
  }
  const files = notes().filter(file => !leftOut.includes(file));
  const pairs = new Set(files.flatMap(file => linksIn(file).filter(to => files.includes(to) && to !== file).map(to => [file, to].sort().join('|'))));
  const lines = [...pairs].sort().map(pair => pair.split('|') as [string, string]);
  const dots = files.map((file, index): Dot => {
    const layer = layers.findIndex(entry => entry.files.includes(file));
    if (layer < 0) throw new Error(`${file} is missing from docs/architecture/README.md`);
    const turn = index * 2.399963;
    return {
      file, layer, title: read(file).match(/^# (.+)$/m)![1]!, links: lines.filter(line => line.includes(file)).length,
      x: Math.cos(turn) * 40 * Math.sqrt(index + 1), y: Math.sin(turn) * 40 * Math.sqrt(index + 1),
    };
  });
  return { layers: layers.map(layer => layer.name), dots, lines };
}

const radius = (dot: Dot) => 7 + dot.links * 1.7;

/** Dots push each other away and links pull them together, the same way every time. */
function settle(dots: Dot[], lines: [string, string][]) {
  const byFile = new Map(dots.map(dot => [dot.file, dot]));
  for (let step = 0; step < 1500; step++) {
    const heat = 14 * (1 - step / 1500);
    const push = new Map(dots.map(dot => [dot, { x: -dot.x * 0.018, y: -dot.y * 0.03 }]));
    for (const a of dots) for (const b of dots) {
      if (a === b) continue;
      const [dx, dy] = [a.x - b.x, (a.y - b.y) * 1.25];
      const far = Math.max(1, Math.hypot(dx, dy));
      const force = 15000 / far ** 2;
      push.get(a)!.x += dx / far * force;
      push.get(a)!.y += dy / far * force;
    }
    for (const line of lines) {
      const [a, b] = [byFile.get(line[0])!, byFile.get(line[1])!];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const pull = (Math.hypot(dx, dy) - 130) * 0.0009;
      for (const [dot, sign] of [[a, 1], [b, -1]] as const) {
        push.get(dot)!.x += dx * pull * sign;
        push.get(dot)!.y += dy * pull * sign;
      }
    }
    for (const [dot, { x, y }] of push) {
      const size = Math.max(1, Math.hypot(x, y) / heat);
      dot.x += x / size;
      dot.y += y / size;
    }
  }
  const fit = (values: number[], from: number, to: number) => {
    const [low, high] = [Math.min(...values), Math.max(...values)];
    return (value: number) => from + (value - low) / (high - low) * (to - from);
  };
  const [x, y] = [fit(dots.map(dot => dot.x), 110, width - 150), fit(dots.map(dot => dot.y), 50, height - 110)];
  for (const dot of dots) [dot.x, dot.y] = [Math.round(x(dot.x)), Math.round(y(dot.y))];
}

const themes = {
  light: { back: '#ffffff', line: '#c9c9c6', text: '#262626', layers: ['#2f6fd0', '#7a52c7', '#1d8a5b', '#a3a29c'] },
  dark: { back: '#1e1e1e', line: '#4a4a4a', text: '#dcdcdc', layers: ['#6ea3f0', '#a88bfa', '#4fbf8b', '#8a8a86'] },
};

export function draw(): Record<keyof typeof themes, string> {
  const { layers, dots, lines } = graph();
  settle(dots, lines);
  const byFile = new Map(dots.map(dot => [dot.file, dot]));
  const svg = ({ back, line, text, layers: colors }: typeof themes.light) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="18" role="img" aria-label="A graph of ${dots.length} notes and the links between them">
<rect width="${width}" height="${height}" rx="12" fill="${back}"/>
<g stroke="${line}" stroke-width="1.5">
${lines.map(([from, to]) => `<line data-link="${from} ${to}" x1="${byFile.get(from)!.x}" y1="${byFile.get(from)!.y}" x2="${byFile.get(to)!.x}" y2="${byFile.get(to)!.y}"/>`).join('\n')}
</g>
${dots.map(dot => `<circle cx="${dot.x}" cy="${dot.y}" r="${radius(dot).toFixed(1)}" fill="${colors[dot.layer]}"/>`).join('\n')}
<g fill="${text}" text-anchor="middle" stroke="${back}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">
${dots.map(dot => `<text x="${dot.x}" y="${Math.round(dot.y + radius(dot) + 20)}">${dot.title}</text>`).join('\n')}
</g>
<g fill="${text}" font-size="16">
${layers.map((name, index) => `<circle cx="${60 + index * 220}" cy="${height - 30}" r="7" fill="${colors[index]}"/><text x="${75 + index * 220}" y="${height - 24}">${name}</text>`).join('\n')}
</g>
</svg>
`;
  return { light: svg(themes.light), dark: svg(themes.dark) };
}

if (import.meta.main) for (const [theme, svg] of Object.entries(draw())) {
  const file = join(folder, `map-${theme}.svg`);
  writeFileSync(file, svg);
  console.log(`Drew ${relative(process.cwd(), file)}`);
}
