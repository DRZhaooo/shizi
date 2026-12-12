import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { articles } from '../app/data/knowledge.ts';

function readData(file) {
  return JSON.parse(
    readFileSync(new URL('../public/writing-data/' + file + '.json', import.meta.url), 'utf8'),
  );
}

test('知识库四类各有至少九课，作为进度标识的课名唯一且可导入', () => {
  const topics = ['笔顺', '部件', '辨字', '表达'];
  for (const topic of topics) {
    assert.ok(articles.filter((a) => a.topic === topic).length >= 9, topic);
  }
  const titles = new Set();
  for (const { title, topic } of articles) {
    assert.ok(topics.includes(topic), title);
    assert.ok(title.trim() && title === title.trim() && title.length < 100, title);
    assert.ok(!titles.has(title), '重复课名 ' + title);
    titles.add(title);
  }
});

test('每课讲解、例子与小测完整，三个选项互异且正确答案可选', () => {
  for (const a of articles) {
    assert.equal(a.options.length, 3, a.title);
    for (const text of [a.lead, a.body, a.example, a.question, a.why, ...a.options]) {
      assert.equal(typeof text, 'string', a.title);
      assert.ok(text.trim(), a.title);
    }
    assert.equal(new Set(a.options.map((s) => s.trim())).size, 3, a.title);
    assert.ok(Number.isInteger(a.answer) && a.answer >= 0 && a.answer < a.options.length, a.title);
  }
});

test('小课练习组可备份，练习字均可从站点分包加载并逐笔演示', () => {
  const index = readData('index');
  const packs = new Map();
  for (const { chars, title } of articles) {
    assert.ok(chars.length >= 1 && chars.length <= 10, title);
    assert.equal(new Set(chars).size, chars.length, title);
    for (const c of chars) {
      const label = title + ' / ' + c;
      const id = c.codePointAt(0) % 64;
      if (!packs.has(id)) packs.set(id, readData(id));
      const glyph = packs.get(id)[c];
      assert.ok(index[c]?.pinyin && index[c].count > 0 && glyph, label);
      assert.equal(glyph.strokes.length, index[c].count, label);
      assert.equal(glyph.medians.length, index[c].count, label);
      assert.ok(
        glyph.strokes.every((s) => s.startsWith('M')),
        label,
      );
      assert.ok(
        glyph.medians.every((points) => points.length >= 2),
        label,
      );
    }
  }
});
