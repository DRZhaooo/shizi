import { lookingA } from './data/looking-a.ts';
import { lookingB } from './data/looking-b.ts';
import { lookingC } from './data/looking-c.ts';
import { lookingScrolls } from './data/looking-scrolls.ts';
import type { Artwork } from './data/artworks.ts';

const lessons = { ...lookingA, ...lookingB, ...lookingC, ...lookingScrolls };
export function looking(work: Artwork) {
  const [topic, reading, prompt, x, y] = lessons[work.id];
  return { topic, reading, prompt, x: x / 100, y: y / 100 };
}
