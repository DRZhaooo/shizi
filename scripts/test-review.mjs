import test from 'node:test';
import assert from 'node:assert/strict';
import { dueChars, streak, reviewPlan } from '../app/schedule.ts';

const day = (n) => '2026-12-' + String(n).padStart(2, '0');
const study = (journal = {}, review = '') => ({ journal, review });
const pass = { dictate: 1 },
  miss = { miss: 1 };

test('无存档时不制造数字，只有错字时可复习但不计完成', () => {
  const p = reviewPlan(study(), day(1));
  assert.equal(p.chars, '');
  assert.equal(p.nextDay, null);
  assert.equal(p.days, 0);
  assert.equal(p.longest, 0);
  assert.equal(p.week.length, 7);
  const journal = { [day(2)]: { 永: miss } };
  const attempts = study(journal, '永');
  assert.equal(dueChars(attempts, day(2)), '永');
  assert.equal(streak(attempts, day(2)), 0);
  assert.equal(reviewPlan(attempts, day(2)).practiced, 0);
  assert.equal(dueChars(study(journal), day(5)), '');
});

test('描红、临写次日首次听写，重复描摹不延后，错字优先且不重复', () => {
  const journal = {
    [day(2)]: { 月: { trace: 1 }, 水: { copy: 2 } },
    [day(1)]: { 水: { trace: 5 } },
    [day(3)]: { 火: miss },
  };
  assert.equal(dueChars(study(journal), day(1)), '');
  assert.equal(dueChars(study(journal), day(2)), '水');
  assert.equal(dueChars(study(journal), day(3)), '水月');
  const p = reviewPlan(study(journal, '火月'), day(3));
  assert.equal(p.chars, '火月水');
  assert.equal(p.retry, 2);
  assert.equal(p.first, 1);
  assert.equal(p.days, 2);
  assert.equal(p.practiced, 2);
});

test('同日多次只升一级，提前复习不延后，到期后按 1、3、7、14、30 天复习', () => {
  const b = study({ [day(1)]: { 永: { dictate: 20 } } });
  assert.equal(dueChars(b, day(2)), '永');
  for (const [n, next] of [
    [2, day(5)],
    [4, day(5)],
    [5, day(12)],
    [12, day(26)],
    [26, '2027-01-25'],
  ]) {
    b.journal[day(n)] = { 永: pass };
    assert.equal(reviewPlan(b, day(n)).nextDay, next);
    assert.equal(dueChars(b, next), '永');
  }
  b.journal['2027-01-25'] = { 永: pass };
  assert.equal(reviewPlan(b, '2027-01-25').nextDay, '2027-02-24');
  assert.equal(reviewPlan(b, '2027-01-25').passed, 1);
});

test('错后重置间隔，同日先对后错与先错后对按复习本最终状态区分', () => {
  const journal = {
    [day(1)]: { 永: pass },
    [day(2)]: { 永: pass },
    [day(4)]: { 永: { dictate: 1, miss: 1 } },
  };
  assert.equal(dueChars(study(journal, '永'), day(4)), '永');
  assert.equal(dueChars(study(journal), day(4)), '');
  assert.equal(dueChars(study(journal), day(5)), '永');
});

test('按本地日历统计连练，今天尚未练时保留昨天的连续记录', () => {
  const b = study({
    '2024-02-28': { 山: pass },
    '2024-02-29': { 山: pass },
    '2024-03-01': { 山: pass },
    '2024-03-02': { 川: miss },
    '2024-03-04': { 日: pass },
  });
  assert.equal(streak(b, '2024-03-01'), 3);
  assert.equal(streak(b, '2024-03-02'), 3);
  assert.equal(streak(b, '2024-03-03'), 0);
  assert.equal(streak(b, '2024-03-04'), 1);
  const p = reviewPlan(b, '2024-03-04');
  assert.equal(p.longest, 3);
  assert.deepEqual(
    p.week.map((d) => d.count),
    [0, 1, 1, 1, 0, 0, 1],
  );
  assert.equal(p.passed, 2);
});

test('跨组复习按到期日排列，列表完整且不改写原有存档', () => {
  const chars = '永水山川日月风雨云林早晚春夏秋冬年时间周我';
  const b = study(
    {
      '2026-12-31': Object.fromEntries([...chars].map((c) => [c, { copy: 1 }])),
      '2026-12-30': { 我: { trace: 1 } },
    },
    '春月',
  );
  const old = structuredClone(b);
  const queue = dueChars(b, '2027-01-01');
  assert.equal(queue, '春月我永水山川日风雨云林早晚夏秋冬年时间周');
  assert.equal(queue.length, chars.length);
  assert.deepEqual(b, old);
});
