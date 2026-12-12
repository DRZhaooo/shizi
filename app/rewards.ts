import { collection } from './collection.ts';
import { journey } from './journey.ts';
import { poems, type Verse } from './data/poems.ts';
import { paintings, masterpieces, dedications, type Artwork } from './data/artworks.ts';
import type { Book, Group } from './model';

function groups(name: string, verses: Verse[]): Group[] {
  return verses.map(({ line }, i) => ({
    title: name + ' · ' + (i + 1),
    chars: [...new Set(line.match(/\p{Unified_Ideograph}/gu))].join(''),
    note: line,
  }));
}
export const readings = [groups('唐诗', poems.唐诗), groups('宋词', poems.宋词)];
export const totalWorks = paintings.length + masterpieces.length + dedications.length;

export function rewards(journal: Book['journal']) {
  const album = collection(journal, paintings.length);
  const scrolls = Math.min(masterpieces.length, Math.floor(album.count / 100));
  const volumes = readings.map((g) => journey(journal, g));
  const complete = volumes.map((v) => v.finished === v.chapters.length);
  const total = album.earned + scrolls + complete.filter(Boolean).length;
  return { ...album, scrolls, volumes, complete, total };
}
export type Rewards = ReturnType<typeof rewards>;

// A single character can finish a chapter, a century and a verse on the same stroke.
export function received(before: Rewards, after: Rewards): Artwork[] {
  return [
    ...masterpieces.slice(before.scrolls, after.scrolls),
    ...paintings.slice(before.earned, after.earned),
    ...dedications.filter((_, i) => after.complete[i] && !before.complete[i]),
  ];
}
