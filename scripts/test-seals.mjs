import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { riddles } from '../app/data/riddles.ts';
import { characters } from '../app/data/characters.ts';
import { looking } from '../app/looking.ts';
import { readings } from '../app/rewards.ts';
import {
  cabinet,
  remainingTitle,
  validReflections,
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

test('练够字数自动入藏，旧版待题名画卷也直接打开，写到一半的画名仍可续练', () => {
  assert.equal(cabinet({ journal: log(letters.slice(0, 9)), signatures: { he: '鹤' } }).opened.size, 0);
  assert.deepEqual([...cabinet({ journal: log(letters.slice(0, 10)) }).opened], ['he']);
  for (const signatures of [undefined, {}, { he: '鹤', qianli: '江' }]) {
    const { opened } = cabinet({ journal: hundred, signatures });
    assert.equal(opened.size, 11);
    assert.ok(opened.has('he') && opened.has('qianli'));
  }
  assert.equal(remainingTitle(scrolls[0], { qianli: '江' }), '江');
  assert.equal(remainingTitle(scrolls[0], { qianli: '江山' }), '');
  assert.equal(remainingTitle(scrolls[0], undefined), '');
  assert.equal(signedTitle(scrolls[0], '江').join(''), '千里江□图');
  const journal = log(
    letters +
      readings
        .flat()
        .map((g) => g.chars)
        .join(''),
  );
  assert.equal(cabinet({ journal }).opened.size, 112);
});

test('112 幅画各有一处可定位的细节、一段导赏和一句随笔引导', () => {
  const guides = all.map(looking);
  assert.equal(new Set(guides.map((g) => g.reading)).size, 112);
  assert.equal(new Set(guides.map((g) => g.prompt)).size, 112);
  for (const { topic, reading, prompt, x, y } of guides) {
    assert.ok(
      topic.length >= 2 && reading.length > 20 && prompt.length >= 8 && /[？。]$/.test(prompt),
      prompt,
    );
    assert.ok(x > 0 && x < 1 && y > 0 && y < 1, reading);
  }
});

test('观画随笔兼容旧备份，只接收已入藏画作的百字以内文本', () => {
  for (const ok of [undefined, {}, { he: '鹤影落在檐上。', qianli: '山'.repeat(100) }])
    assert.ok(validReflections(hundred, ok));
  for (const bad of [null, [], { he: 42 }, { he: '云'.repeat(101) }, { missing: '木' }, { qingming: '桥' }]) {
    assert.equal(validReflections(hundred, bad), false);
  }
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
