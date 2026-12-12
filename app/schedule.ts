import type { Book, RecordDay } from './model';

const intervals = [1, 3, 7, 14, 30] as const;

// Journal keys are local calendar dates. Convert the date, not the current
// moment, to an ordinal so a 23- or 25-hour day still counts as one day.
function localDay() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
const ordinal = (date: string) => Date.parse(date + 'T00:00:00Z') / 86_400_000;
const dateAt = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);
const finished = (entry: RecordDay[string]) => !!(entry.trace || entry.copy || entry.dictate);

export function streak(book: Book, day = localDay()): number {
  const active = (n: number) => Object.values(book.journal[dateAt(n)] || {}).some(finished);
  let end = ordinal(day);
  if (!active(end)) end--;
  let count = 0;
  while (active(end - count)) count++;
  return count;
}

type Schedule = { next: number; stage: number };

export function reviewPlan(book: Book, day = localDay()) {
  const now = ordinal(day);
  const schedule = new Map<string, Schedule>();
  const activity = new Map<number, number>();
  const passed = new Set<string>();
  for (const date of Object.keys(book.journal).sort()) {
    const n = ordinal(date);
    if (n > now) continue;
    let count = 0;
    for (const [char, entry] of Object.entries(book.journal[date])) {
      const previous = schedule.get(char);
      if (finished(entry)) count++;
      // An uncorrected miss alone belongs only to the explicit review list.
      // A user removing that entry should not be forced to practice it again.
      if (!previous && !finished(entry)) continue;
      const item = previous && !entry.miss ? previous : { next: n + 1, stage: 0 };
      if (entry.dictate) {
        passed.add(char);
        // One promotion per due day. Early practice never moves a deadline.
        if (!item.stage || n >= item.next) {
          item.next = n + intervals[item.stage];
          item.stage = Math.min(item.stage + 1, intervals.length - 1);
        }
      }
      schedule.set(char, item);
    }
    if (count) activity.set(n, count);
  }

  // The journal aggregates attempts within each date. Only book.review tells
  // us whether a later miss or a successful retry finished that day's work.
  const retry = new Set(book.review);
  const due: { char: string; day: number; first: boolean }[] = [];
  let nextDay = Infinity;
  for (const [char, item] of schedule) {
    if (retry.has(char)) continue;
    if (item.next > now) nextDay = Math.min(nextDay, item.next);
    else due.push({ char, day: item.next, first: item.stage === 0 });
  }
  due.sort((a, b) => a.day - b.day);

  let best = 0,
    run = 0;
  for (const n of activity.keys()) {
    run = activity.has(n - 1) ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return {
    chars: [...retry, ...due.map((d) => d.char)].join(''),
    retry: retry.size,
    first: due.filter((d) => d.first).length,
    nextDay: Number.isFinite(nextDay) ? dateAt(nextDay) : null,
    days: activity.size,
    practiced: schedule.size,
    passed: passed.size,
    longest: best,
    week: Array.from({ length: 7 }, (_, i) => ({
      date: dateAt(now + i - 6),
      count: activity.get(now + i - 6) || 0,
    })),
  };
}

export function dueChars(book: Book, day = localDay()): string {
  return reviewPlan(book, day).chars;
}
