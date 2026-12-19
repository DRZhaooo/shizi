import type { Book, Group, RecordDay } from './model';

const perWork = 10;

function collectDay(day: RecordDay, seen: Set<string>) {
  for (const [char, entry] of Object.entries(day)) {
    if ((entry.trace ?? 0) > 0 || (entry.copy ?? 0) > 0 || (entry.dictate ?? 0) > 0) seen.add(char);
  }
}

export function collection(journal: Book['journal'], works: number) {
  const seen = new Set<string>();
  const dates: string[] = [];
  // Journal keys are local YYYY-MM-DD dates. Reconstruct every milestone in
  // calendar order, including multiple works earned on the same day.
  for (const date of Object.keys(journal).sort()) {
    collectDay(journal[date], seen);
    while (dates.length < works && seen.size >= (dates.length + 1) * perWork) dates.push(date);
  }
  const count = seen.size;
  const earned = dates.length;
  const next = earned < works ? (earned + 1) * perWork - count : 0;
  const steps = Array.from({ length: works }, (_, i) => Math.max(0, Math.min(perWork, count - i * perWork)));
  return { count, earned, next, steps, dates };
}

export function practicedLetters(journal: Book['journal']) {
  const seen = new Set<string>();
  for (const day of Object.values(journal)) collectDay(day, seen);
  return seen;
}

export function freshGroup(journal: Book['journal'], groups: Group[], size = 10): string {
  if (size <= 0) return '';
  const seen = practicedLetters(journal);
  const chars: string[] = [];
  for (const group of groups) {
    for (const char of group.chars) {
      if (seen.has(char)) continue;
      seen.add(char);
      chars.push(char);
      if (chars.length >= size) return chars.join('');
    }
  }
  return chars.join('');
}
