import type { Book, Group } from './model';

// Rebuild the scroll from the journal so older backups and practice outside
// the chapter picker earn the same credit. A later miss never erases a piece.
export function journey(journal: Book['journal'], groups: Group[]) {
  const practiced = new Set<string>();
  for (const day of Object.values(journal)) {
    for (const [char, entry] of Object.entries(day)) {
      if (entry.trace || entry.copy || entry.dictate) practiced.add(char);
    }
  }

  const chapters = groups.map((group) => {
    const chars = [...group.chars];
    const done = chars.filter((c) => practiced.has(c));
    return {
      group,
      done: done.join(''),
      count: done.length,
      total: chars.length,
      complete: done.length === chars.length,
      next: Math.max(
        0,
        chars.findIndex((c) => !practiced.has(c)),
      ),
    };
  });

  return {
    chapters,
    count: chapters.reduce((sum, chapter) => sum + chapter.count, 0),
    total: chapters.reduce((sum, chapter) => sum + chapter.total, 0),
    finished: chapters.filter((chapter) => chapter.complete).length,
    next: Math.max(
      0,
      chapters.findIndex((chapter) => !chapter.complete),
    ),
  };
}
