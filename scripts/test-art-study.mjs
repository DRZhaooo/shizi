import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  catalogue,
  cropFor,
  findArt,
  lineGroup,
  lineProgress,
  lineWork,
  nextLine,
} from '../app/art-study.ts';
import { artLines } from '../app/data/art-lines.ts';
import { looking } from '../app/looking.ts';
import { framing, reframe } from '../app/art-frame.ts';
import { lineEntry } from '../app/line-sound.ts';
import { artWords } from '../app/data/art-words.ts';
import { cabinet } from '../app/seals.ts';
import { paintings, masterpieces, dedications } from '../app/data/artworks.ts';

const index = JSON.parse(readFileSync('public/writing-data/index.json', 'utf8'));
const work = (id) => catalogue.find((w) => w.id === id);
const line = (id) => lineGroup(work(id));
const approx = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, actual + ' instead of ' + expected);

test('逐画短句齐全且字不重复，每个字有拼音和笔画，字帖可从备份辨认', () => {
  assert.deepEqual(Object.keys(artLines).sort(), catalogue.map((w) => w.id).sort());
  assert.equal(new Set(Object.values(artLines)).size, catalogue.length);
  for (const [i, w] of catalogue.entries()) {
    const group = lineGroup(w);
    assert.match(group.note, /^\p{Unified_Ideograph}{5}[，？]\p{Unified_Ideograph}{5}[。？]$/u);
    assert.equal(new Set(group.chars).size, 10, w.title);
    for (const c of group.chars) assert.ok(index[c]?.count > 0 && index[c].pinyin, c);
    assert.equal(lineWork(structuredClone(group)), w);
    assert.equal(lineWork({ ...group, chars: group.chars.slice(1) }), undefined);
    assert.equal(lineWork({ ...group, title: '我的字帖' }), undefined);
    assert.deepEqual(nextLine(w), lineGroup(catalogue[(i + 1) % catalogue.length]));
  }
});

test('短句续练从第一个未写对的字开始，错字仍可计为新字', () => {
  const w = paintings[0],
    g = lineGroup(w);
  const journal = {
    '2026-12-10': { 一: { copy: 1 }, 鹤: { dictate: 1 }, 落: { miss: 1 }, 头: { trace: 1 } },
    '2026-12-11': { 鹤: { trace: 1 } },
  };
  const stats = cabinet({ journal });
  assert.deepEqual(lineProgress(w, stats.practiced), { group: g, next: 2, fresh: 7 });
  assert.equal(stats.opened.size, 0);
  const seen = new Set(g.chars);
  assert.deepEqual(lineProgress(w, seen), { group: g, next: 0, fresh: 0 });
  assert.deepEqual(lineProgress(w, new Set()), { group: g, next: 0, fresh: 10 });
});

test('多音字按画中短句的语境读，其他练习不会套用短句的读音', () => {
  for (const [id, c, sound] of [
    ['1976.94', '舍', 'shè'],
    ['1952.285', '行', 'háng'],
    ['1966.367', '处', 'chù'],
    ['1980.12', '只', 'zhī'],
    ['1965.28', '朝', 'zhāo'],
    ['1997.106', '重', 'chóng'],
    ['1977.173', '没', 'mò'],
    ['qianli', '卷', 'juàn'],
    ['yeyan', '屏', 'píng'],
    ['yeyan', '乐', 'yuè'],
    ['1963.582', '子', 'zi'],
  ]) {
    const match = lineEntry(line(id), c);
    assert.equal(match?.pinyin, sound, c);
    assert.ok(match.spokenWord.includes(c));
    assert.equal(lineEntry({ ...line(id), title: '我的字帖' }, c), undefined);
  }
  for (const [id, c] of [
    ['1982.152', '行'],
    ['niu', '朝'],
    ['bunian', '重'],
    ['1967.36', '卷'],
  ])
    assert.equal(lineEntry(line(id), c)?.pinyin, undefined);
});

test('画中每个字都有短释义和两个配词，听写指出二字词里要写的位置', () => {
  const used = new Set();
  for (const w of catalogue) {
    const group = lineGroup(w);
    for (const c of group.chars) {
      used.add(c);
      const { meaning, words, prompt } = lineEntry(group, c);
      assert.ok(meaning && meaning.length <= 12, c);
      assert.equal(new Set(words).size, 2, c);
      for (const word of words) assert.ok(word.includes(c) && word.length <= 3, word);
      const [, cue, position] = prompt.match(/^请写“(..)”的第([一二])个字。$/u);
      assert.equal(cue, words[0]);
      assert.equal(cue[position === '一' ? 0 : 1], c, w.title + ' ' + prompt);
      assert.notEqual(cue[0], cue[1], prompt);
    }
  }
  assert.deepEqual(used, new Set(Object.keys(artWords)));
  assert.equal(lineEntry(line('he'), '山'), undefined);
  assert.equal(lineEntry(line('he'), '檐').words[0], '屋檐');
  assert.equal(lineEntry(line('niu'), '朝').words[0], '朝向');
  assert.equal(lineEntry(line('1965.28'), '朝').words[0], '今朝');
});

test('寻画可跨册、长卷、诗词题赠检索，入藏和随笔筛选可叠加搜索', () => {
  const opened = new Set(['he', masterpieces[0].id, dedications[0].id]);
  const notes = { he: '檐边的风像潮水。', qianli: '  ' };
  const list = (q = '', f = '全部') => findArt(q, f, opened, notes);
  assert.equal(list().length, 112);
  assert.deepEqual(list('《瑞鹤图》'), [paintings[0]]);
  assert.deepEqual(list(' 张择端   动势 '), [masterpieces[1]]);
  assert.deepEqual(list('唐诗卷'), [dedications[0]]);
  assert.deepEqual(list('宋词卷'), [dedications[1]]);
  assert.deepEqual(
    list('', '已入藏').map((w) => w.id),
    [...opened],
  );
  assert.deepEqual(list('', '有随笔'), [paintings[0]]);
  assert.deepEqual(list('潮水', '有随笔'), [paintings[0]]);
  assert.deepEqual(list('清明', '已入藏'), []);
  assert.ok(list('留白').includes(masterpieces[3]));
  assert.ok(list('双翅还未收').includes(paintings[0]));
  assert.equal(findArt('', '有随笔', opened, undefined).length, 0);
});

test('每张封面、缩略图、横竖屏读画页都能看见导赏标出的细节', () => {
  for (const w of catalogue) {
    const pt = looking(w);
    for (const [width, height, center] of [
      [191, 123, 0.5],
      [484, 464, 0.5],
      [365, 222, 0.5],
      [768, 288, 0.58],
      [362, 236, 0.73],
    ]) {
      const scale = Math.max(width / w.width, height / w.height);
      const [px, py] = cropFor(w, width, height, center).split(' ').map(parseFloat);
      assert.ok(px >= 0 && px <= 100 && py >= 0 && py <= 100);
      const x = pt.x * w.width * scale - ((w.width * scale - width) * px) / 100;
      const y = pt.y * w.height * scale - ((w.height * scale - height) * py) / 100;
      assert.ok(x >= 0 && x <= width && y >= 0 && y <= height, w.id);
    }
  }
});

test('收起工具和转屏后长卷保留视线中心，适屏状态仍显示完整作品', () => {
  const landscape = { width: 1070, height: 523 };
  const upright = { width: 725, height: 1030 };
  for (const w of catalogue) {
    const before = framing(w, landscape),
      after = framing(w, upright);
    const fit = before.contain({ x: 0, y: 0, scale: before.fit });
    const whole = reframe(w, fit, landscape, upright);
    approx(whole.scale, after.fit);
    approx(whole.x * 2 + w.width * whole.scale, upright.width);
    approx(whole.y * 2 + w.height * whole.scale, upright.height);
    if (!before.panorama) continue;
    const scale = before.start * 1.45;
    const prior = before.contain({ scale, x: landscape.width / 2 - w.width * scale * 0.48, y: 0 });
    const next = reframe(w, prior, landscape, upright);
    approx((upright.width / 2 - next.x) / (w.width * next.scale), 0.48);
    approx(next.scale / after.start, 1.45);
    const again = reframe(w, next, upright, landscape);
    approx(again.x, prior.x);
    approx(again.scale, scale);
  }
});
