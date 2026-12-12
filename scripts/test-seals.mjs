import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { riddles } from '../app/data/riddles.ts';
import { characters } from '../app/data/characters.ts';
import { readings } from '../app/rewards.ts';
import {
  cabinet,
  preserveCollection,
  shelves,
  shortTitle,
  signedTitle,
  validSignatures,
} from '../app/seals.ts';
import { checkStroke } from '../app/stroke-check.ts';

const [album, scrolls] = shelves;
const all = shelves.flat();
const letters = characters.map((x) => x.char).join('');
const log = (text) => ({ '2026-12-13': Object.fromEntries([...text].map((c) => [c, { trace: 1 }])) });
const hundred = log(letters.slice(0, 100));

test('112 个题名各有线索，缺字可练，待补字不会提前出现在题面', () => {
  const index = JSON.parse(readFileSync('public/writing-data/index.json', 'utf8'));
  const packs = new Map();
  assert.deepEqual(Object.keys(riddles).sort(), all.map((w) => w.id).sort());
  assert.equal(new Set(Object.values(riddles).map((r) => r.clue)).size, 112);
  for (const work of all) {
    const { key, clue } = riddles[work.id];
    assert.equal(key.length, album.includes(work) ? 1 : 2);
    assert.ok(shortTitle(work).includes(key));
    assert.ok(clue.length >= 10 && new Set(key).size === key.length);
    assert.equal(signedTitle(work, key).join(''), shortTitle(work));
    for (let i = 0; i < key.length; i++) {
      const c = key[i];
      assert.ok(!clue.includes(c));
      const text = signedTitle(work, key.slice(0, i));
      assert.ok(text.includes('□') && !text.includes(c));
      assert.ok(index[c].pinyin);
      const n = c.codePointAt(0) % 64;
      if (!packs.has(n)) packs.set(n, JSON.parse(readFileSync('public/writing-data/' + n + '.json', 'utf8')));
      const { medians } = packs.get(n)[c];
      assert.equal(medians.length, index[c].count);
      for (const [stroke, points] of medians.entries())
        assert.equal(checkStroke(points, medians, stroke), 'ok', c);
    }
  }
});

test('字数达标只得卷，写齐题名才入藏，两字题名中途退出可从第二字继续', () => {
  const unclaimed = { journal: hundred, signatures: {} };
  const first = cabinet(preserveCollection(unclaimed));
  assert.equal(first.pending.length, 11);
  assert.equal(first.opened.size, 0);
  const partial = { ...unclaimed, signatures: { he: '鹤', qianli: '江' } };
  const midway = cabinet(preserveCollection(JSON.parse(JSON.stringify(partial))));
  assert.ok(midway.opened.has('he'));
  assert.ok(midway.partial.has(scrolls[0]));
  assert.ok(!midway.opened.has('qianli'));
  assert.equal(midway.pending.length, 10);
  assert.equal(signedTitle(scrolls[0], '江').join(''), '千里江□图');
  const full = cabinet({ ...partial, signatures: { ...partial.signatures, qianli: '江山' } });
  assert.ok(full.opened.has('qianli'));
  assert.equal(full.pending.length, 9);
  assert.equal(cabinet({ journal: log('水'), signatures: { he: '鹤' } }).opened.size, 0);
});

test('旧版存档保留原藏画，只迁移一次，此后新得的卷待题；不改动日志', () => {
  const legacy = { journal: hundred };
  const current = preserveCollection(legacy);
  assert.equal(current.journal, legacy.journal);
  assert.equal(cabinet(current).opened.size, 11);
  assert.equal(cabinet(current).pending.length, 0);
  const later = preserveCollection({ ...current, journal: log(letters.slice(0, 110)) });
  assert.equal(cabinet(later).opened.size, 11);
  assert.deepEqual(cabinet(later).pending, [album[10]]);
  const finished = {
    journal: log(
      letters +
        readings
          .flat()
          .map((g) => g.chars)
          .join(''),
    ),
  };
  assert.equal(cabinet(preserveCollection(finished)).opened.size, 112);
  assert.equal(cabinet({ ...finished, signatures: {} }).pending.length, 112);
});

test('备份允许旧版本和未题名的空表，拒绝不存在、错序或未达标的题名', () => {
  for (const ok of [undefined, {}, { he: '鹤', qianli: '江' }, { qianli: '江山' }])
    assert.ok(validSignatures(hundred, ok));
  for (const bad of [
    null,
    [],
    { he: true },
    { he: '' },
    { he: '鹤鹤' },
    { missing: '木' },
    { qianli: '山' },
    { qingming: '清明' },
  ]) {
    assert.equal(validSignatures(hundred, bad), false);
  }
});
