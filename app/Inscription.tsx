import { useEffect, useState } from 'react';
import { CirclePlay, Eye, EyeOff, RotateCcw, Volume2 } from 'lucide-react';
import { Sheet } from './Sheet';
import { Ink, type Line } from './Ink';
import { getGlyph, pronounce, type Dictionary, type Preferences, type Glyph } from './model';
import { checkStroke } from './stroke-check';
import type { Artwork } from './data/artworks';
import { riddles } from './data/riddles';
import { shelfNames, shelfOf, numberOf, signedTitle } from './seals';
import './inscription.css';

type Props = {
  work: Artwork;
  written: string;
  settings: Preferences;
  dict: Dictionary;
  close: () => void;
  sign: (letter: string) => void;
};
export function Inscription(props: Props) {
  // A second character starts with a clean board and its own assistance settings.
  return (
    <Sheet title="补写画名" close={props.close} wide>
      <Signature key={props.work.id + '-' + props.written.length} {...props} />
    </Sheet>
  );
}

function Signature({ work, written, settings, dict, sign, close }: Props) {
  const { key, clue } = riddles[work.id];
  const char = key[written.length];
  const meta = dict[char];
  const [glyph, load] = useState<Glyph>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [lines, draw] = useState<Line[]>([]);
  const [trace, guide] = useState(false);
  const [demo, show] = useState(false);
  const [hint, say] = useState('');
  const [misses, miss] = useState(0);
  useEffect(() => {
    let active = true;
    getGlyph(char)
      .then((g) => {
        if (active) load(g);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
      window.speechSynthesis?.cancel();
    };
  }, [char, attempt]);
  const stroke = lines.length;
  function write(line: Line) {
    if (!glyph || stroke >= glyph.strokes.length) return;
    const result = checkStroke(line.points, glyph.medians, stroke);
    if (result !== 'ok') {
      const feedback = {
        position: '落笔位置偏了',
        direction: '这一笔方向反了',
        order: '笔顺不对',
        shape: '这一笔的形状不太像',
      };
      if (misses >= 1 && !trace) {
        guide(true);
        say('已打开描红，沿红色笔画写');
      } else say(feedback[result] + '，再试一次');
      miss(misses + 1);
      return;
    }
    say('');
    miss(0);
    draw([...lines, line]);
    if (stroke + 1 === glyph.strokes.length) sign(char);
  }
  return (
    <div className="inscription">
      <div className="riddle">
        <div className="riddle-art">
          <img
            alt=""
            src={'./art/thumb/' + work.id + '.webp'}
            style={{ objectPosition: work.position + '% center' }}
          />
        </div>
        <span className="riddle-label">
          {shelfNames[shelfOf(work)]} · {numberOf(work)}
          {shelfOf(work) > 1 ? '题赠' : '所得'}
        </span>
        <h2 className="masked-title">
          《
          {signedTitle(work, written).map((c, i) =>
            c === '□' || c === '◇' ? (
              <span
                key={i}
                aria-label={c === '□' ? '待写的字' : '下一字'}
                className={c === '□' ? 'now' : ''}
              />
            ) : (
              c
            ),
          )}
          》
        </h2>
        <p>{clue}</p>
        <div className="pronounce-key">
          {key.length > 1 && (
            <small>
              第 {written.length + 1} / {key.length} 字
            </small>
          )}
          <b>{meta.pinyin}</b> · {meta.count} 画
          <button
            aria-label="听读音"
            onClick={() => pronounce(char, () => say('此设备暂时无法朗读，请看拼音'))}
          >
            <Volume2 size={19} />
          </button>
        </div>
        <p className="riddle-note">先试着默写，想不起来就看笔顺或跟着描。</p>
        <button className="later" onClick={close}>
          返回赏画
        </button>
      </div>
      <div className="seal-desk">
        <div className="seal-status" role="status">
          {failed ? (
            <>
              <span>笔顺未载入，请联网</span>
              <button
                className="link"
                onClick={() => {
                  fail(false);
                  retry((n) => n + 1);
                }}
              >
                重试
              </button>
            </>
          ) : !glyph ? (
            '正在备墨…'
          ) : demo ? (
            '看一遍笔顺，再自己写'
          ) : (
            <>
              <span className={hint ? 'advice' : ''}>
                {hint || (trace ? '从白点起笔，沿红色笔画写' : stroke ? '接着写下一笔' : '请在格中写字')}
              </span>
              <small>
                {stroke} / {glyph.strokes.length} 笔
              </small>
            </>
          )}
        </div>
        <Ink
          glyph={glyph}
          trace={trace}
          settings={settings}
          lines={lines}
          compare={false}
          demo={demo ? 'all' : null}
          onDemoEnd={() => show(false)}
          disabled={!glyph}
          onStroke={write}
          onFinger={() => say('已开启仅用 Apple Pencil 书写')}
        />
        <div className="seal-actions">
          <button
            disabled={!glyph}
            onClick={() => {
              say('');
              show(!demo);
            }}
            aria-pressed={demo}
          >
            <CirclePlay />
            {demo ? '停演示' : '看笔顺'}
          </button>
          <button
            disabled={!glyph}
            onClick={() => {
              show(false);
              say('');
              miss(0);
              guide(!trace);
            }}
            aria-pressed={trace}
          >
            {trace ? <EyeOff /> : <Eye />}
            {trace ? '关描红' : '跟着描'}
          </button>
          <button
            disabled={!stroke && !hint}
            onClick={() => {
              show(false);
              draw([]);
              say('');
              miss(0);
            }}
          >
            <RotateCcw />
            重写
          </button>
        </div>
      </div>
    </div>
  );
}
