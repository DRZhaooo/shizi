import test from 'node:test';
import assert from 'node:assert/strict';
import { journey } from '../app/journey.ts';
import { lessons } from '../app/data/lessons.ts';

const groups = [
  { title: '山水', chars: '永水山川' },
  { title: '时光', chars: '早晚' },
  { title: '居家', chars: '桌椅' },
];

test('空存档从首章首字开始，不计未完成的错字', () => {
  const empty = journey({}, groups);
  assert.deepEqual(empty.chapters[0], {
    group: groups[0],
    done: '',
    count: 0,
    total: 4,
    complete: false,
    next: 0,
  });
  assert.deepEqual([empty.count, empty.total, empty.finished, empty.next], [0, 8, 0, 0]);
  assert.deepEqual(journey({ '2025-03-02': { 永: { miss: 2 }, 水: {} } }, groups), empty);
});

test('旧记录跨天、跨模式合并，重练不计两次，按章节字序找到漏字', () => {
  const journal = {
    '2026-02-02': { 山: { dictate: 2 }, 永: { trace: 3 }, 花: { copy: 1 } },
    '2025-12-31': { 川: { copy: 1 }, 永: { dictate: 1 }, 水: { miss: 1 } },
    '2026-02-03': { 川: { miss: 1 } },
  };
  const snapshot = structuredClone(journal);
  const progress = journey(journal, groups);
  assert.deepEqual(progress.chapters[0], {
    group: groups[0],
    done: '永山川',
    count: 3,
    total: 4,
    complete: false,
    next: 1,
  });
  assert.equal(progress.count, 3);
  assert.equal(progress.finished, 0);
  assert.deepEqual(journal, snapshot);
});

test('允许跳章，补写后跳到最早未完成的一章，错后写对可补齐画面', () => {
  const journal = {
    '2026-03-04': { 桌: { copy: 1 }, 椅: { dictate: 1 }, 晚: { copy: 1 } },
    '2026-03-05': { 永: { trace: 1 }, 山: { trace: 1 }, 川: { trace: 1 }, 水: { miss: 1 } },
  };
  const before = journey(journal, groups);
  assert.deepEqual([before.finished, before.next, before.count], [1, 0, 6]);
  assert.equal(before.chapters[2].complete, true);
  journal['2026-03-05'].水.dictate = 1;
  const after = journey(journal, groups);
  assert.deepEqual([after.finished, after.next, after.count], [2, 1, 7]);
  assert.equal(after.chapters[1].next, 0);
  assert.equal(after.chapters[0].next, 0);
});

test('主题十章百字全满后回到开头，所有章节都能从首字重练', () => {
  const courses = lessons.map(({ title, items }) => ({
    title,
    chars: items.map((item) => item.char).join(''),
  }));
  const day = Object.fromEntries(courses.flatMap(({ chars }) => [...chars].map((c) => [c, { trace: 1 }])));
  assert.equal(Object.keys(day).length, 100);
  const result = journey({ '2026-01-01': day, '2026-01-02': day }, courses);
  assert.deepEqual([result.finished, result.next, result.count, result.total], [10, 0, 100, 100]);
  for (const chapter of result.chapters) {
    assert.equal(chapter.done, chapter.group.chars);
    assert.deepEqual([chapter.count, chapter.total, chapter.complete, chapter.next], [10, 10, true, 0]);
  }
});
