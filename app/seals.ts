import { practicedLetters } from './collection.ts';
import type { Book } from './model';
import { paintings, masterpieces, dedications, type Artwork } from './data/artworks.ts';
import { riddles } from './data/riddles.ts';
import { rewards, type Rewards } from './rewards.ts';

export const shelves = [paintings, masterpieces, [dedications[0]], [dedications[1]]];
export const shelfNames = ['十字一画', '百字长卷', '唐诗卷', '宋词卷'];
export const shelfOf = (work: Artwork) => shelves.findIndex((s) => s.includes(work));
export function numberOf(work: Artwork) {
  const shelf = shelfOf(work);
  return shelf < 2 ? (shelves[shelf].indexOf(work) + 1) * (shelf === 0 ? 10 : 100) + ' 字' : '十篇';
}
export const shortTitle = (work: Artwork) => work.title.replace(/（[^）]*）/g, '');

function eligible(stats: Rewards) {
  return [
    ...paintings.slice(0, stats.earned),
    ...masterpieces.slice(0, stats.scrolls),
    ...dedications.filter((_, i) => stats.complete[i]),
  ];
}

// The journal alone determines which works have entered the collection.
// The optional title exercise can be incomplete without hiding an earned work.
export function cabinet(book: Pick<Book, 'journal' | 'signatures'>) {
  const stats = rewards(book.journal);
  return {
    ...stats,
    practiced: practicedLetters(book.journal),
    opened: new Set(eligible(stats).map((w) => w.id)),
  };
}

export function validReflections(journal: Book['journal'], value: unknown) {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { opened } = cabinet({ journal });
  return Object.entries(value).every(
    ([id, text]) => opened.has(id) && typeof text === 'string' && text.length <= 100,
  );
}

export function remainingTitle(work: Artwork, signatures: Book['signatures']) {
  const saved = signatures?.[work.id] || '';
  const answer = riddles[work.id].key;
  return saved !== answer && answer.startsWith(saved) ? saved : '';
}
export function validSignatures(journal: Book['journal'], value: unknown) {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const ids = new Set(eligible(rewards(journal)).map((w) => w.id));
  return Object.entries(value).every(
    ([id, prefix]) =>
      ids.has(id) && typeof prefix === 'string' && prefix.length > 0 && riddles[id].key.startsWith(prefix),
  );
}

export function signedTitle(work: Artwork, written: string) {
  const key = riddles[work.id].key;
  return [...shortTitle(work)].map((c) => {
    const n = key.indexOf(c);
    return n < 0 || n < written.length ? c : n === written.length ? '□' : '◇';
  });
}
