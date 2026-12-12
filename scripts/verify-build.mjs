import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { Script } from 'node:vm';

const read = (path) => readFileSync('dist/' + path, 'utf8');
const html = read('index.html');
const worker = read('sw.js');
new Script(worker);
for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  assert.ok(url.startsWith('./'), 'Use a relative path for deployment: ' + url);
  assert.ok(statSync('dist/' + url).isFile(), url);
  assert.ok(worker.includes(JSON.stringify(url.slice(2))), 'Missing offline asset: ' + url);
}
for (const name of ['spring', 'river', 'autumn', 'winter', 'scroll']) {
  assert.ok(worker.includes(name + '.webp'));
}
for (const file of [
  'licenses.txt',
  'writing-data/ARPHICPL.TXT',
  'writing-data/cnchar-MIT.txt',
  'writing-data/credits.txt',
]) {
  assert.ok(read(file).length > 300, file);
}
const index = JSON.parse(read('writing-data/index.json'));
const seen = new Set();
let strokes = 0;
for (let i = 0; i < 64; i++) {
  const pack = JSON.parse(read('writing-data/' + i + '.json'));
  assert.ok(pack._notice?.includes('Arphic'));
  delete pack._notice;
  for (const [char, glyph] of Object.entries(pack)) {
    assert.equal(char.codePointAt(0) % 64, i, char);
    assert.equal(glyph.strokes.length, index[char].count, char);
    assert.equal(glyph.medians.length, index[char].count, char);
    assert.ok(index[char].pinyin, char);
    strokes += index[char].count;
    seen.add(char);
  }
}
assert.equal(seen.size, Object.keys(index).length);
console.log('Verified offline shell, licenses and ' + seen.size + ' glyphs (' + strokes + ' strokes).');
