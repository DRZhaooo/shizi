import { lineEntry } from './line-sound';
import { characters, starters } from './data/characters';
import { lessons, type LessonItem } from './data/lessons';

export type Mode = 'trace' | 'copy' | 'dictate';
export type Group = { title: string; chars: string; note?: string };
export type Glyph = { strokes: string[]; medians: number[][][] };
export type Dictionary = Record<
  string,
  Pick<LessonItem, 'pinyin' | 'structure' | 'radical'> & { count: number; words?: string[] }
>;
export type Card = LessonItem & { count: number; spokenWord?: string; prompt?: string };
export type Preferences = {
  penOnly: boolean;
  grid: '米字格' | '田字格' | '方格';
  width: number;
  goal: number;
  speed: number;
};
export type RecordDay = Record<string, Partial<Record<Mode | 'miss', number>>>;
export type Book = {
  group: Group;
  index: number;
  mode: Mode;
  favorites: string;
  review: string;
  journal: Record<string, RecordDay>;
  settings: Preferences;
  drafts: Record<string, string>;
  custom: Group[];
  learned?: string[];
  signatures?: Record<string, string>;
  reflections?: Record<string, string>;
  paper?: string;
  calm?: boolean;
};
export const courses: Group[] = lessons.map((l) => ({
  title: l.title,
  chars: l.items.map((c) => c.char).join(''),
}));
export const common: Group[] = Array.from({ length: Math.ceil(characters.length / 10) }, (_, i) => ({
  title: '常用字 ' + (i + 1),
  chars: characters
    .slice(i * 10, i * 10 + 10)
    .map((c) => c.char)
    .join(''),
}));

const curated = new Map(lessons.flatMap((l) => l.items).map((c) => [c.char, c]));
export const empty: Book = {
  group: courses[0],
  index: 0,
  mode: 'trace',
  favorites: '',
  review: '',
  journal: {},
  settings: { penOnly: false, grid: '米字格', width: 2, goal: 10, speed: 1 },
  drafts: {},
  custom: [],
};
export const key = 'shizi.notebook.v1';
export function getBook(): Book {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (
        typeof saved?.group?.chars === 'string' &&
        saved.group.chars[saved.index] &&
        ['trace', 'copy', 'dictate'].includes(saved.mode)
      ) {
        return { ...empty, ...saved, settings: { ...empty.settings, ...saved.settings } };
      }
    }
  } catch {
    /* When storage is blocked use the current session. */
  }
  return empty;
}
export const today = (d = new Date()) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(
    '-',
  );
export const completed = (day: RecordDay = {}) =>
  Object.keys(day).filter((c) => day[c].trace || day[c].copy || day[c].dictate);
export const toggleItem = (s: string, c: string) => (s.includes(c) ? s.replace(c, '') : c + s);
export function record(b: Book, char: string, result: Mode | 'miss') {
  const date = today();
  const day = b.journal[date] || {};
  const previous = day[char] || {};
  let review = b.review;
  if (result === 'miss') review = char + review.replace(char, '');
  if (result === 'dictate') review = review.replace(char, '');
  return {
    ...b,
    review,
    journal: {
      ...b.journal,
      [date]: { ...day, [char]: { ...previous, [result]: (previous[result] || 0) + 1 } },
    },
  };
}
// Keep the neutral-tone particles in their sentence context. The same glyph
// can have another reading in the general dictionary (e.g. dì in 地图).
const particles: Record<string, Pick<LessonItem, 'words' | 'meaning' | 'sentence'>> = {
  的: {
    words: ['整齐的字', '我的书'],
    meaning: '放在名词前，说明是哪一个',
    sentence: '她写了一行整齐的字。',
  },
  地: {
    words: ['认真地写', '慢慢地说'],
    meaning: '放在动作前，说明怎样做',
    sentence: '她认真地写下了这句话。',
  },
  得: {
    words: ['写得整齐', '说得清楚'],
    meaning: '放在动作后，补充结果或程度',
    sentence: '这一行字写得很整齐。',
  },
};
export function cardFor(char: string, dict: Dictionary, group?: Group): Card {
  const details = curated.get(char);
  const old = starters[char];
  const meta = dict[char];

  const words = meta?.words || [];
  const basic = {
    char,
    ...meta,
    structure: meta?.structure?.replace(/结构$/, '') || '',
    words,
    sentence: old?.sentence || '',
    meaning: old?.meaning || '',
    tip: '观察每一笔的起点和收笔，再关掉提示试一次。',
  };
  const card = {
    ...basic,
    ...details,
    ...(group?.title === '画中十字' ? lineEntry(group, char) : undefined),
  };
  if (group?.title === '表达练习' && group.chars === '的地得' && particles[char]) {
    return { ...card, ...particles[char], pinyin: 'de' };
  }
  if (group?.note?.includes(char)) {
    const text = group.note,
      at = text.indexOf(char);
    const start = Math.max(0, Math.min(at - 8, text.length - 18));
    card.sentence =
      (start ? '…' : '') + text.slice(start, start + 18) + (start + 18 < text.length ? '…' : '');
  }
  return card;
}
export function clean(s: string, dict: Dictionary) {
  return Array.from(new Set([...s].filter((c) => dict[c]))).join('');
}
const packs = new Map<number, Promise<Record<string, Glyph>>>();
export async function getGlyph(char: string) {
  const id = char.codePointAt(0)! % 64;
  if (!packs.has(id)) {
    const response = fetch('./writing-data/' + id + '.json').then((r) => {
      if (!r.ok) throw Error('pack unavailable');
      return r.json();
    });
    packs.set(id, response);
    if (packs.size > 8) packs.delete(packs.keys().next().value!);
  }
  try {
    const item = (await packs.get(id)!)[char];
    if (!item?.strokes?.length) throw Error('no strokes');
    return item;
  } catch (e) {
    packs.delete(id);
    throw e;
  }
}
export function pronounce(text: string, fail: () => void) {
  if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) {
    fail();
    return;
  }
  const synth = speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  u.rate = 0.8;
  const voice = synth.getVoices().find((v) => /^zh[-_]CN/i.test(v.lang));
  if (voice) u.voice = voice;
  u.onerror = (e) => {
    if (!['canceled', 'interrupted'].includes(e.error)) fail();
  };
  synth.speak(u);
}
export const dictationText = (c: Card) =>
  c.prompt ||
  (c.pinyin === 'de' && particles[c.char]?.words[0] === c.words[0]
    ? c.words[0] + '，请写出其中读轻声的助词。'
    : c.words[0]
      ? c.words[0] + '的' + c.char
      : c.char);
export const blanks = (s: string, c: string) => s.replaceAll(c, '＿');
