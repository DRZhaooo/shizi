import { useEffect, useRef, useState } from 'react';
import {
  Layers,
  Image as ImageIcon,
  Bookmark,
  Check,
  CirclePlay,
  CircleStop,
  Eraser,
  Headphones,
  Lightbulb,
  Maximize,
  Minimize,
  RefreshCw,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import { Ink, Example, type Line } from './Ink';
import { checkStroke } from './stroke-check';
import { blanks, dictationText, getGlyph, type Book, type Card, type Mode, type Glyph } from './model';

import { Breakdown } from './Knowledge';
import type { Article } from './data/knowledge';
import { lineWork } from './art-study';
import { Detail } from './ArtImage';
import { Scenery, Postcard, paperFor } from './Stationery';

const modes = [
  ['trace', '描红'],
  ['copy', '临写'],
  ['dictate', '听写'],
] as const;
const corrections = {
  order: '笔顺不对，先写标红的这一笔',
  direction: '方向反了，从白点开始写',
  position: '位置偏了，试着从白点起笔',
  shape: '笔形有点偏差，再描一次',
};
type Props = {
  book: Book;
  card: Card;
  focus: boolean;
  setFocus: (f: boolean) => void;
  changeMode: (m: Mode) => void;
  star: () => void;
  next: () => void;
  read: (a: Article) => void;
  grade: (result: Mode | 'miss') => boolean;
  speak: (s: string) => void;
  toast: (s: string) => void;
};
function Highlight({ text, char }: { text: string; char: string }) {
  return (
    <>
      {text.split(char).map((s, i) => (
        <span key={i}>
          {i !== 0 && <b>{char}</b>}
          {s}
        </span>
      ))}
    </>
  );
}
export function Practice({
  book,
  card,
  focus,
  setFocus,
  changeMode,
  star,
  next,
  grade,
  speak,
  toast,
  read: readArticle,
}: Props) {
  const { char, meaning, words, sentence, pinyin, tip, count, structure, radical } = card;
  const { mode, settings, favorites } = book;
  const [breakdown, analyze] = useState(false);
  const [postcard, preview] = useState(false);
  const paper = paperFor(book.paper);
  const painting = lineWork(book.group);
  const saved = favorites.includes(char);
  const [glyph, setGlyph] = useState<Glyph>();
  const [attempt, retry] = useState(0);
  const [failed, fail] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [demo, setDemo] = useState<'all' | 'one' | null>(null);
  const [reveal, show] = useState(false);
  const [hint, setHint] = useState(false);
  const [feedback, say] = useState('');
  const [mistake, setMistake] = useState(false);
  const [revealedBefore, setRevealedBefore] = useState(false);
  const [marked, mark] = useState(false);
  const feedbackTimer = useRef<number>(0);
  const trace = mode === 'trace' && !failed;
  const done = trace && lines.length === count;
  const hidden = mode === 'dictate' && !reveal;
  const awaiting = !glyph && !failed;
  const read = () => speak(dictationText(card));
  useEffect(() => {
    let valid = true;
    getGlyph(char)
      .then((g) => {
        if (valid) setGlyph(g);
      })
      .catch(() => {
        if (valid) fail(true);
      });
    return () => {
      valid = false;
      clearTimeout(feedbackTimer.current);
    };
  }, [char, attempt]);
  function message(s = '', wrong = false) {
    window.clearTimeout(feedbackTimer.current);
    say(s);
    setMistake(wrong);
    if (s)
      feedbackTimer.current = window.setTimeout(
        () => {
          say('');
          setMistake(false);
        },
        wrong ? 2400 : 1150,
      );
  }
  function draw(line: Line) {
    if (trace && glyph) {
      const result = checkStroke(line.points, glyph.medians, lines.length);
      if (result !== 'ok') {
        message(corrections[result], true);
        return;
      }
      if (lines.length + 1 === count) {
        if (!marked) {
          grade('trace');
          mark(true);
        }
        message();
      } else message('第 ' + (lines.length + 1) + ' 笔正确');
    }
    setLines((prev) => [...prev, line]);
  }
  function reset(undo = false) {
    message();
    setDemo(null);
    show(false);
    setHint(false);
    if (!undo) setRevealedBefore(false);
    setLines(undo ? lines.slice(0, -1) : []);
    if (!undo) mark(false);
  }
  function retryLoad() {
    reset();
    fail(false);
    retry((n) => n + 1);
  }
  const turn = () => {
    if (hidden || reveal) window.speechSynthesis?.cancel();
    next();
  };
  const toggleHint = () => {
    if (trace && !done) {
      message();
      setDemo(demo ? null : 'one');
    } else setHint(!hint);
  };
  const playDemo = () => {
    message();
    setDemo(demo ? null : 'all');
  };
  const finish = (correct: boolean) => {
    if (!correct || !lines.length) {
      grade('miss');
      reset();
      toast('已加入复习本，可以再写一次');
      return;
    }
    const showingAward = grade(mode === 'dictate' && !revealedBefore ? 'dictate' : 'copy');
    if (!showingAward) turn();
  };
  const mask = (s: string) => blanks(s, char);
  const status = () => {
    if (failed)
      return (
        <>
          笔顺未载入，可自由写 <button onClick={retryLoad}>重新加载</button>
        </>
      );
    if (demo) return demo === 'one' ? tip : '正在演示笔顺';
    if (awaiting) return '正在准备笔顺…';
    if (reveal && revealedBefore && lines.length) return '看过范字了，这次按临写记录';
    if (reveal) return lines.length ? '对照浅红色范字，检查自己的笔迹' : '看一眼范字，再试着背下来';
    if (done)
      return (
        <span className="success">
          <Check size={18} /> 全部写对了！<button onClick={() => changeMode('dictate')}>试试听写</button>
        </span>
      );
    if (feedback)
      return (
        <span className={mistake ? 'wrong' : 'success'}>
          {!mistake && <Check size={17} />}
          {feedback}
        </span>
      );
    if (hidden)
      return hint
        ? pinyin + '　' + mask(sentence || words[0] || meaning || '想想这个读音')
        : '听读音，写出一个字';
    if (trace)
      return (
        <>
          <span>
            第 <strong>{lines.length + 1}</strong> / {count} 笔
          </span>
          <span className="steps">
            {glyph?.strokes.map((_, n) => (
              <i key={n} className={n === lines.length ? 'current' : n < lines.length ? 'filled' : ''} />
            ))}
          </span>
        </>
      );
    return hint ? tip : '看着范字，独立写一遍';
  };
  return (
    <section className={'desk' + (focus ? ' expanded' : '')}>
      <article className={'reference paper' + (hidden ? ' listening' : '')}>
        {painting && !hidden ? (
          <div className="scenery line-art">
            <Detail work={painting} full />
          </div>
        ) : (
          <Scenery paper={paper.id} />
        )}
        {hidden ? (
          <div className="ear">
            <button className="listen" onClick={read}>
              <Headphones size={30} />
              播放听写
            </button>
            <p>
              {book.group.chars === '的地得' && book.group.title === '表达练习'
                ? '听清短语，写出轻声助词。'
                : '听清词语，写出最后一个字。'}
            </p>
            <button className="link" onClick={() => setHint(!hint)}>
              {hint ? '收起提示' : '看拼音提示'}
            </button>
            {hint && (
              <div className="clue">
                <b>{pinyin}</b>
                <p>{mask(sentence || words[0] || meaning || '')}</p>
              </div>
            )}
          </div>
        ) : (
          <>
            <button
              className="analyze"
              disabled={!glyph}
              aria-label="笔画拆解"
              onClick={() => {
                setDemo(null);
                analyze(true);
              }}
            >
              <Layers size={17} />
              <span>拆解</span>
            </button>
            <button
              className={'save icon' + (saved ? ' saved' : '')}
              aria-label={saved ? '取消收藏' : '收藏这个字'}
              aria-pressed={saved}
              onClick={star}
            >
              <Bookmark size={23} fill={saved ? 'currentColor' : 'none'} />
            </button>
            <div className="specimen">
              <button
                className="study-glyph"
                aria-label="查看单字笔顺"
                disabled={!glyph}
                onClick={() => {
                  setDemo(null);
                  analyze(true);
                }}
              >
                <Example glyph={glyph} char={char} />
              </button>
              <button
                className="pinyin"
                onClick={() =>
                  speak(
                    card.spokenWord ||
                      (['为', '还', '行', '地', '的', '了', '重', '长', '得', '着', '便', '干'].includes(
                        char,
                      ) && words[0]
                        ? words[0]
                        : char),
                  )
                }
                aria-label={'朗读 ' + char + ' ' + pinyin}
              >
                {pinyin}
                <span>
                  <Volume2 size={18} />
                </span>
              </button>
            </div>
            <div className="facts">
              {radical && (
                <span>
                  部首 <b>{radical}</b>
                </span>
              )}
              <span>
                笔画 <b>{count}</b>
              </span>
              {structure && (
                <span>
                  结构 <b>{structure}</b>
                </span>
              )}
            </div>
            <div className="detail">
              {meaning && <p className="meaning">{meaning}</p>}
              {words.length > 0 && (
                <div className="words">
                  {words.map((w) => (
                    <button key={w} onClick={() => speak(w)}>
                      {w}
                    </button>
                  ))}
                </div>
              )}
              {painting ? (
                <button
                  className="sentence spoken-line"
                  onClick={() => speak(sentence)}
                  aria-label={'朗读 ' + sentence}
                >
                  <span>
                    <Highlight text={sentence} char={char} />
                  </span>
                  <Volume2 size={16} />
                </button>
              ) : (
                <p className="sentence">{sentence ? <Highlight text={sentence} char={char} /> : tip}</p>
              )}
            </div>
          </>
        )}
      </article>
      <article className="workspace paper">
        <div className="board-head">
          <div className="modes" role="group" aria-label="练习模式">
            {modes.map(([id, label]) => (
              <button
                key={id}
                aria-pressed={mode === id}
                onClick={() => {
                  if (mode !== id) changeMode(id);
                  else if (id === 'dictate') read();
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="assist">
            {hidden ? (
              <button className="link" onClick={read}>
                <Volume2 />
                再听一遍
              </button>
            ) : (
              <button className="link" onClick={playDemo} disabled={!glyph}>
                {demo ? <CircleStop /> : <CirclePlay />}
                {demo ? '停止演示' : '笔顺演示'}
              </button>
            )}
            <i />
            <button
              className="icon"
              aria-label={focus ? '退出专注' : '专注书写'}
              onClick={() => setFocus(!focus)}
            >
              {focus ? <Minimize /> : <Maximize />}
            </button>
          </div>
        </div>
        {focus && !hidden && (
          <div className="focus-sample">
            <Example glyph={glyph} char={char} />
            <span>{pinyin}</span>
          </div>
        )}
        <div className="writing">
          <Ink
            glyph={glyph}
            trace={trace}
            lines={lines}
            settings={settings}
            compare={reveal}
            demo={demo}
            onDemoEnd={() => setDemo(null)}
            disabled={reveal || done || awaiting}
            onStroke={draw}
            onFinger={() => toast('已开启仅用手写笔，可在设置中关闭')}
          />
          {done && !demo && (
            <span className="seal-mark" aria-hidden="true">
              佳
            </span>
          )}
          <div className={'status' + (!trace && !reveal ? ' reserve' : '')} role="status">
            {status()}
          </div>
        </div>
        <div className="board-foot">
          {reveal ? (
            <>
              <div className="tools">
                <button
                  className="tool"
                  onClick={() => {
                    if (mode === 'dictate') setRevealedBefore(true);
                    show(false);
                    setDemo(null);
                  }}
                >
                  <X />
                  继续写
                </button>
                {lines.length > 0 && (
                  <button className="tool souvenir" onClick={() => preview(true)}>
                    <ImageIcon />
                    手写笺
                  </button>
                )}
              </div>
              <div className="rating">
                <button className="soft" onClick={() => finish(false)}>
                  再练一次
                </button>
                <button className="primary" onClick={() => finish(true)} disabled={!lines.length}>
                  写对了
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="tools">
                <button className="tool" onClick={() => reset(true)} disabled={!lines.length || !!demo}>
                  <Undo2 />
                  撤销
                </button>
                <button
                  className="tool"
                  onClick={() => reset()}
                  disabled={!lines.length && !demo && !feedback && !hint}
                >
                  <Eraser />
                  重写
                </button>
                {done ? (
                  <button className="tool souvenir" onClick={() => preview(true)}>
                    <ImageIcon />
                    手写笺
                  </button>
                ) : (
                  <button className="tool" onClick={toggleHint} disabled={awaiting || !!demo}>
                    <Lightbulb />
                    {!trace && hint ? '收起' : '提示'}
                  </button>
                )}
              </div>
              {trace ? (
                <button className="primary" onClick={turn}>
                  {book.index === book.group.chars.length - 1 ? '本组回顾' : '下一个字'}
                </button>
              ) : (
                <button className="primary" disabled={!!demo} onClick={() => show(true)}>
                  {lines.length ? '核对答案' : hidden ? '看答案' : '查看范字'}
                </button>
              )}
            </>
          )}
        </div>
        {!trace && !reveal && (
          <button className="skip link" onClick={turn}>
            <RefreshCw size={15} />
            跳过此字
          </button>
        )}
      </article>
      {breakdown && glyph && (
        <Breakdown
          card={card}
          glyph={glyph}
          speed={settings.speed}
          close={() => analyze(false)}
          read={(a) => {
            analyze(false);
            readArticle(a);
          }}
        />
      )}
      {postcard && (
        <Postcard
          card={card}
          lines={lines}
          initial={paper.id}
          calm={!!book.calm || matchMedia('(prefers-reduced-motion: reduce)').matches}
          close={() => preview(false)}
        />
      )}
    </section>
  );
}
