import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { poems } from '../app/data/poems.ts';

const dictionary = JSON.parse(
  readFileSync(new URL('../public/writing-data/index.json', import.meta.url), 'utf8'),
);

test('唐诗和宋词各有十篇，篇名唯一，作者、原句和赏读提示齐全', () => {
  for (const kind of ['唐诗', '宋词']) {
    const entries = poems[kind];
    assert.equal(entries.length, 10, kind);
    assert.equal(new Set(entries.map((entry) => entry.title)).size, entries.length, kind);
    for (const { title, author, line, note } of entries) {
      for (const field of [title, author, line, note]) {
        assert.ok(field.trim() && field === field.trim(), kind + ' / ' + title);
      }
      assert.ok(title.length <= 40 && line.length <= 100, '超出备份长度限制 ' + title);
    }
  }
});

test('诗词节选中的所有汉字都能练习，去重后可保存在同一组', () => {
  for (const { title, line } of Object.values(poems).flat()) {
    const chars = [...new Set(line.match(/\p{Unified_Ideograph}/gu))];
    assert.ok(chars.length > 0 && chars.length <= 10, title);
    for (const char of chars) {
      assert.ok(dictionary[char]?.pinyin && dictionary[char].count > 0, title + ' / ' + char);
    }
  }
});
