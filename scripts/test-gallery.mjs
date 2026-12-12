import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { paintings, masterpieces, dedications } from '../app/data/artworks.ts';
import { characters } from '../app/data/characters.ts';
import { rewards, received, readings, totalWorks } from '../app/rewards.ts';

const journal = (chars) => ({ '2026-01-10': Object.fromEntries([...chars].map((c) => [c, { copy: 1 }])) });
const all = [...paintings, ...masterpieces, ...dedications];
const letters = characters.map((c) => c.char).join('');

test('112 件藏品的来源、赏读提示、字帖和图录齐全', () => {
  const index = JSON.parse(readFileSync('public/writing-data/index.json', 'utf8'));
  const catalogue = readFileSync('ARTWORKS.md', 'utf8');
  assert.deepEqual([paintings.length, masterpieces.length, dedications.length], [100, 10, 2]);
  assert.equal(new Set(all.map((w) => w.id)).size, 112);
  assert.equal(new Set(all.map((w) => w.source)).size, 112);
  for (const w of all) {
    assert.match(w.id, /^[a-z0-9.]+$/);
    assert.ok(catalogue.includes(w.source), w.title);
    assert.ok(w.title && w.artist && w.era && w.museum && w.note && w.source.startsWith('https://'));
    assert.ok(w.position >= 0 && w.position <= 100);
    const note = w.title + '。' + w.note;
    assert.ok(note.length <= 100);
    assert.ok(new Set([...note].filter((c) => index[c])).size >= 10, w.title);
  }
});

test('百字同时获得册页和长卷，旧记录重算不重复发奖', () => {
  const before = rewards(journal(letters.slice(0, 99)));
  const after = rewards(journal(letters.slice(0, 100)));
  assert.deepEqual(
    received(before, after).map((x) => x.id),
    ['qianli', paintings[9].id],
  );
  assert.equal(after.total, 11);
  assert.deepEqual(received(after, rewards(journal(letters.slice(0, 100)))), []);
  assert.equal(after.dates[9], '2026-01-10');
  assert.equal(after.scrolls, 1);
  assert.equal(after.next, 10);
  assert.equal(rewards(journal(letters.slice(0, 200))).scrolls, 2);
});

test('诗词题赠独立于千字进度，同一个字可以补齐两卷', () => {
  const texts = readings.map((volume) => volume.map((group) => group.chars).join(''));
  assert.deepEqual(rewards(journal(texts[0])).complete, [true, false]);
  assert.deepEqual(rewards(journal(texts[1])).complete, [false, true]);
  const common = [...texts[0]].find((c) => texts[1].includes(c));
  assert.ok(common);
  const before = rewards(journal(texts.join('').replaceAll(common, '')));
  const after = rewards(journal(texts.join('')));
  assert.deepEqual(before.complete, [false, false]);
  assert.deepEqual(after.complete, [true, true]);
  assert.deepEqual(received(before, after).slice(-2), dedications);
  const full = rewards(journal(letters + texts.join('')));
  assert.equal(full.total, totalWorks);
  assert.equal(full.next, 0);
  assert.equal(full.scrolls, 10);
  assert.equal(full.earned, 100);
});
