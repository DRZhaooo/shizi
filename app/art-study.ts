import type { Book, Group } from './model';
import { artLines } from './data/art-lines.ts';
import type { Artwork } from './data/artworks.ts';
import { shelves, shelfNames, shelfOf } from './seals.ts';
import { looking } from './looking.ts';

export const catalogue = shelves.flat();
const captions = new Map(catalogue.map((w) => [artLines[w.id], w]));

export function lineGroup(work: Artwork) {
  const note = artLines[work.id];
  const chars = note.match(/\p{Unified_Ideograph}/gu)!.join('');
  return { title: '画中十字', chars, note };
}

// A saved line carries its text just like a verse, with no new backup fields.
export function lineWork(group: Group) {
  const w = group.title === '画中十字' && group.note ? captions.get(group.note) : undefined;
  return w && group.chars === lineGroup(w).chars ? w : undefined;
}

export function nextLine(work: Artwork) {
  return lineGroup(catalogue[(catalogue.indexOf(work) + 1) % catalogue.length]);
}

export function lineProgress(work: Artwork, practiced: Set<string>) {
  const group = lineGroup(work);
  const letters = [...group.chars];
  const fresh = letters.filter((c) => !practiced.has(c));
  return { group, fresh: fresh.length, next: fresh.length ? letters.indexOf(fresh[0]) : 0 };
}

export type Filter = '全部' | '已入藏' | '有随笔';

const fields = new Map(
  catalogue.map((w) => [
    w,
    [w.title, w.artist, w.era, w.museum, shelfNames[shelfOf(w)], looking(w).topic, artLines[w.id]].join(' '),
  ]),
);
export function findArt(query: string, filter: Filter, opened: Set<string>, notes: Book['reflections']) {
  const terms = query
    .replace(/[《》〈〉]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return catalogue.filter((w) => {
    const note = notes?.[w.id]?.trim() || '';
    if (filter === '已入藏' && !opened.has(w.id)) return false;
    if (filter === '有随笔' && !note) return false;
    const text = fields.get(w) + ' ' + note;
    return terms.every((term) => text.includes(term));
  });
}

// Convert a point on the original paper to an object-position for a cover crop.
// The point stays near the middle even when a portrait and a long scroll share a frame.
export function cropFor(work: Artwork, width: number, height: number, center = 0.5) {
  const { x, y } = looking(work);
  const scale = Math.max(width / work.width, height / work.height);
  function focus(axis: number, extent: number, space: number, target: number) {
    const excess = extent * scale - space;
    if (excess <= 0.1) return 50;
    return Math.min(100, Math.max(0, ((axis * extent * scale - space * target) * 100) / excess));
  }
  return focus(x, work.width, width, center) + '% ' + focus(y, work.height, height, 0.5) + '%';
}
