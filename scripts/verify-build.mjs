import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { Script } from 'node:vm';
import { paintings, masterpieces, dedications } from '../app/data/artworks.ts';
import { readdirSync } from 'node:fs';

const read = (path) => readFileSync('dist/' + path, 'utf8');
const html = read('index.html');
const worker = read('sw.js');
new Script(worker);
const gallery = read('gallery.html');
assert.ok(worker.includes('"gallery.html"'));
assert.ok(gallery.includes('<title>拾字 · 藏画阁</title>'));
assert.equal(gallery.replace('拾字 · 藏画阁', '拾字 · 中文练习簿'), html);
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
const works = [...paintings, ...masterpieces, ...dedications];
const files = works.map((w) => w.id + '.webp');
const credits = read('art/credits.md');
assert.deepEqual(readdirSync('dist/art').sort(), [...files, 'credits.md', 'thumb'].sort());
assert.deepEqual(readdirSync('dist/art/thumb').sort(), files.sort());
for (const work of works) {
  assert.ok(credits.includes(work.source));
  for (const prefix of ['', 'thumb/']) {
    const path = 'art/' + prefix + work.id + '.webp';
    const data = readFileSync('dist/' + path);
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', path);
    assert.equal(data.readUInt32LE(4) + 8, data.length, path);
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', path);
    assert.ok(!worker.includes(JSON.stringify(path)), path + ' should only load on demand');
  }
}
console.log('Verified ' + works.length + ' artworks, thumbnails and credits.');
