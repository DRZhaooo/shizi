import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const files = [
  'index.html',
  'mark.svg',
  'touch.png',
  'manifest.webmanifest',
  'river.webp',
  'spring.webp',
  'autumn.webp',
  'winter.webp',
  'scroll.webp',
  'writing-data/index.json',
  'writing-data/credits.txt',
  ...readdirSync('dist/assets').map((name) => 'assets/' + name),
];
const contents = createHash('sha256');
for (const relative of files) contents.update(readFileSync('dist/' + relative));
const hash = contents.digest('hex').slice(0, 14);
const sw = readFileSync('scripts/worker.js', 'utf8')
  .replace('__ASSET_LIST__', JSON.stringify(files))
  .replace('__SHELL_VERSION__', JSON.stringify('shizi-shell-' + hash));
writeFileSync('dist/sw.js', sw);
writeFileSync('dist/.nojekyll', '');
writeFileSync('dist/art/credits.md', readFileSync('ARTWORKS.md'));
const licenses = ['react', 'react-dom', 'scheduler', 'lucide-react']
  .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n');
writeFileSync('dist/licenses.txt', readFileSync('LICENSE', 'utf8') + '\n\n' + licenses);
