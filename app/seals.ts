import type { Book } from './model';
import { paintings, masterpieces, dedications, type Artwork } from './data/artworks.ts';
import { riddles } from './data/riddles.ts';
import { rewards, type Rewards } from './rewards.ts';

export const shelves = [paintings, masterpieces, [dedications[0]], [dedications[1]]];
export const shelfNames = ['十字一画', '百字长卷', '唐诗卷', '宋词卷'];
export const shelfOf = (work: Artwork) => shelves.findIndex((s) => s.includes(work));
export function variant(work: Artwork) {
  const shelf = shelfOf(work);
  return (shelves[shelf].indexOf(work) + shelf * 2) % 6;
}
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

type CollectionBook = Pick<Book, 'journal' | 'signatures'>;
export function cabinet(book: CollectionBook) {
  const stats = rewards(book.journal);
  const earned = eligible(stats);
  const opened = new Set(
    earned.filter((w) => book.signatures?.[w.id] === riddles[w.id].key).map((w) => w.id),
  );
  const pending = earned.filter((w) => !opened.has(w.id));
  return { ...stats, opened, pending, partial: new Set(pending.filter((w) => !!book.signatures?.[w.id])) };
}
export type Cabinet = ReturnType<typeof cabinet>;

// Only v2.2 and earlier omit this field. An empty map in a new notebook
// means the reader deliberately left their first scroll sealed.
export function preserveCollection<T extends CollectionBook>(book: T) {
  if (book.signatures !== undefined) return book;
  const signatures = Object.fromEntries(
    eligible(rewards(book.journal)).map((work) => [work.id, riddles[work.id].key]),
  );
  return { ...book, signatures };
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
