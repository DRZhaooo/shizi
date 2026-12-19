import type { Group } from './model';
import { lineWork } from './art-study.ts';
import { artWords } from './data/art-words.ts';

// Some characters take different readings even within this set of paintings.
// Keep the pinyin, meaning, word buttons and dictation cue in sync.
type Reading = [phrase: string, pinyin: string, entry?: (typeof artWords)[string]];
const sounds: Record<string, Reading> = {
  舍: ['村舍', 'shè'],
  行: ['一行', 'háng', ['这里指排成的一列', '一行', '两行']],
  处: ['处', 'chù'],
  只: ['一只', 'zhī'],
  朝: ['朝阳', 'zhāo', ['早晨，太阳刚升起的时候', '今朝', '朝阳']],
  重: ['几重', 'chóng', ['层，一层又一层', '几重', '重叠']],
  没: ['没树根', 'mò'],
  卷: ['长卷', 'juàn', ['卷起来的书画', '画卷', '长卷']],
  屏: ['屏风', 'píng'],
  乐: ['乐声', 'yuè'],
  子: ['孩子', 'zi', ['接在孩字后面，读轻声', '孩子', '儿子']],
  海: ['海棠', 'hǎi', ['海棠，春天开花的树', '海棠', '海棠花']],
};
export function lineEntry(group: Group, char: string) {
  if (!lineWork(group) || !group.chars.includes(char)) return;
  const sound = sounds[char];
  const reading = sound && group.note!.includes(sound[0]) ? sound : undefined;
  const [meaning, cue, example] = reading?.[2] || artWords[char];
  return {
    ...(reading ? { pinyin: reading[1] } : {}),
    meaning,
    words: [cue, example],
    spokenWord: reading || '还长行着地重便朝卷薄曲露挑转'.includes(char) ? cue : undefined,
    prompt: '请写“' + cue + '”的第' + (cue[0] === char ? '一' : '二') + '个字。',
  };
}
