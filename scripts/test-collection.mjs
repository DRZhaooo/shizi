import assert from 'node:assert/strict';
import test from 'node:test';
import { collection, freshGroup } from '../app/collection.ts';

const trace = (text) => Object.fromEntries([...text].map((char) => [char, { trace: 1 }]));
const first = '永水山川日月风雨云林';
const second = '早晚春夏秋冬年时间周';

test('空存档从第一幅开始，藏品清单为空时仍统计已练字数', () => {
  assert.deepEqual(collection({}, 3), { count: 0, earned: 0, next: 10, steps: [0, 0, 0], dates: [] });
  assert.deepEqual(collection({ '2026-01-05': trace(first) }, 0), {
    count: 10,
    earned: 0,
    next: 0,
    steps: [],
    dates: [],
  });
});

test('第九、十和十一个新字分别对应差一字、获得首幅和次幅开笔', () => {
  const date = '2026-01-05';
  const journal = { [date]: trace(first.slice(1)) };
  assert.deepEqual(collection(journal, 2), { count: 9, earned: 0, next: 1, steps: [9, 0], dates: [] });
  journal[date].永 = { copy: 2, miss: 1 };
  assert.deepEqual(collection(journal, 2), { count: 10, earned: 1, next: 10, steps: [10, 0], dates: [date] });
  journal[date].鹤 = { dictate: 1 };
  assert.deepEqual(collection(journal, 2), { count: 11, earned: 1, next: 9, steps: [10, 1], dates: [date] });
});

test('乱序旧日志按日历顺序还原达成日期，跨年重练和后续失误不影响已获藏品', () => {
  const journal = {
    '2026-03-09': { ...trace(second), 永: { miss: 1 }, 林: { copy: 3 } },
    '2025-12-31': { ...trace(first.slice(1)), 永: { miss: 1 }, 花: { trace: 0 }, 鹤: { copy: -1 } },
    '2026-01-02': { 林: { dictate: 1, copy: 1 }, 永: { dictate: 1 } },
  };
  const before = structuredClone(journal);
  assert.deepEqual(collection(journal, 3), {
    count: 20,
    earned: 2,
    next: 10,
    steps: [10, 10, 0],
    dates: ['2026-01-02', '2026-03-09'],
  });
  assert.deepEqual(journal, before);
});

test('同日可解锁多幅，集齐后额外的字仍计入总数', () => {
  const date = '2026-08-08';
  const journal = { [date]: trace(first + second + '鹤松') };
  assert.deepEqual(collection(journal, 2), {
    count: 22,
    earned: 2,
    next: 0,
    steps: [10, 10],
    dates: [date, date],
  });
  assert.deepEqual(collection(journal, 4), {
    count: 22,
    earned: 2,
    next: 8,
    steps: [10, 10, 2, 0],
    dates: [date, date],
  });
});

test('新字组按顺序跨组去重，保留只写错过的字，写满后返回空串', () => {
  const groups = [
    { title: '一', chars: '永永水山川' },
    { title: '二', chars: '水山川日月风雨云林' },
    { title: '三', chars: second },
  ];
  const journal = {
    '2026-02-02': { 永: { trace: 2 }, 水: { copy: 1 }, 山: { miss: 3 }, 日: { dictate: 1 } },
  };
  assert.equal(freshGroup(journal, groups), '山川月风雨云林早晚春');
  assert.equal(freshGroup(journal, groups, 2), '山川');
  assert.equal(freshGroup(journal, groups, 0), '');
  assert.equal(freshGroup(journal, groups.slice(0, 1)), '山川');
  assert.equal(freshGroup({ '2026-02-02': trace(first + second) }, groups), '');
  assert.equal(freshGroup({}, []), '');
});
