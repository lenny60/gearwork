// Build dist/gearwork.html: the whole app in one file that runs offline from disk.
// Usage: node scripts/bundle.mjs [outFile]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const order = [
  'src/math/contfrac.js', 'src/math/drift.js', 'src/math/solver.js',
  'src/geom/gear.js', 'src/geom/train.js', 'src/export/svg.js',
  'src/presets.js', 'src/ui/lesson.js', 'src/ui/app.js',
];
const js = order
  .map((f) => readFileSync(f, 'utf8')
    .replace(/^import[^;]+;\s*$/gm, '')
    .replace(/^export (?=(const|function|async|let|class))/gm, ''))
  .join('\n;\n')
  .replace(/<\/script/g, '<\\/script');
const favicon = `data:image/svg+xml;base64,${Buffer.from(readFileSync('assets/favicon.svg')).toString('base64')}`;
const html = readFileSync('index.html', 'utf8')
  .replace('<link rel="stylesheet" href="src/styles.css" />', () => `<style>${readFileSync('src/styles.css', 'utf8')}</style>`)
  .replace('<script type="module" src="src/ui/app.js"></script>', () => `<script type="module">${js}</script>`)
  .replaceAll('assets/favicon.svg', favicon);
const out = process.argv[2] ?? 'dist/gearwork.html';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`);
