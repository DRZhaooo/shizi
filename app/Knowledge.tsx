import { useState } from 'react';
import {
  BookOpenText,
  Check,
  CircleCheck,
  CirclePlay,
  CircleStop,
  Feather,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { articles, type Article, type Topic } from './data/knowledge';
import { today, type Book, type Card, type Glyph, type Group } from './model';
import { Animated, Demo } from './Ink';
import { Sheet } from './Sheet';

type Start = (g: Group, index?: number) => void;
const topics: Topic[] = ['笔顺', '部件', '辨字', '表达'];
const signs = { 笔顺: '序', 部件: '形', 辨字: '辨', 表达: '言' };
const chooseDay = () => Math.floor(Date.parse(today() + 'T00:00:00Z') / 86400000) % articles.length;
const related = (c: string) => articles.filter((a) => a.chars.includes(c));
function Deck({ text }: { text: string }) {
  return (
    <div className="deck" aria-hidden="true">
      {[...text].slice(0, 3).map((c) => (
        <span key={c}>{c}</span>
      ))}
    </div>
  );
}

export function Knowledge({ book, read }: { book: Book; read: (a: Article) => void }) {
  const [category, set] = useState('全部');
  const [query, search] = useState('');
  const spotlight = articles[chooseDay()];
  const known = new Set(book.learned);
  const result = articles.filter(
    (a) =>
      (category === '全部' || category === a.topic || (category === '未通过' && !known.has(a.title))) &&
      [a.chars, a.title, a.topic, a.lead, a.body, a.example].join(' ').includes(query.trim()),
  );
  return (
    <section className="page knowledge">
      <div className="heading">
        <h1>知识库</h1>
        <span>
          小测通过　<b>{articles.filter((a) => known.has(a.title)).length}</b> / {articles.length}
        </span>
      </div>
      <div
        className="featured paper"
        style={{ backgroundImage: 'url(./' + (book.paper || 'spring') + '.webp)' }}
      >
        <div>
          <span className="rubric">
            <BookOpenText size={18} />
            每日一课　·　{spotlight.topic}
          </span>
          <h2>{spotlight.title}</h2>
          <p>{spotlight.lead}</p>
          <button className="primary" onClick={() => read(spotlight)}>
            {known.has(spotlight.title) ? '再读一遍' : '读一读'}
          </button>
        </div>
      </div>
      <div className="shelf-controls">
        <div className="subtabs">
          {['全部', ...topics, '未通过'].map((t) => (
            <button key={t} aria-pressed={category === t} onClick={() => set(t)}>
              {t}
            </button>
          ))}
        </div>
        <div className="searchbar">
          <Search size={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            aria-label="搜索知识"
            placeholder="搜字或知识点，如「横折」"
          />
          {query && (
            <button aria-label="清空关键词" onClick={() => search('')}>
              <X size={18} />
            </button>
          )}
        </div>
      </div>
      <div className="lessons-grid">
        {result.map((a) => (
          <button key={a.title} className="article-tile" onClick={() => read(a)}>
            <div className="topic-line">
              <span className={'chapter ' + a.topic}>
                <i>{signs[a.topic]}</i>
                {a.topic}
              </span>
              {known.has(a.title) ? (
                <span className="pass">
                  <CircleCheck size={16} />
                  已通过
                </span>
              ) : (
                <Deck text={a.chars} />
              )}
            </div>
            <strong>{a.title}</strong>
            <span className="short-text">{a.lead}</span>
          </button>
        ))}
      </div>
      {!result.length && (
        <div className="empty">
          <BookOpenText />
          {!query && category === '未通过' ? '小测已经全部通过。' : '没有找到对应的课程。'}
          <button
            className="link"
            onClick={() => {
              search('');
              set('全部');
            }}
          >
            查看全部
          </button>
        </div>
      )}
    </section>
  );
}

function StudyButtons({ chars, start, title }: { chars: string; start: Start; title: string }) {
  return (
    <div className="study-actions">
      <div>
        {[...chars].map((c, i) => (
          <button className="character-key" key={c} onClick={() => start({ chars, title }, i)}>
            {c}
          </button>
        ))}
      </div>
      <button className="primary" onClick={() => start({ chars, title })}>
        <Feather size={18} />
        练这组字
      </button>
    </div>
  );
}

export function Reader({
  item,
  close,
  pass,
  start,
}: {
  item: Article;
  close: () => void;
  pass: () => void;
  start: Start;
}) {
  const [choice, answer] = useState(-1);
  const correct = choice === item.answer;
  return (
    <Sheet title={item.topic + '小课'} close={close} wide>
      <article className="reader">
        <h2>{item.title}</h2>
        <p>{item.body}</p>
        <blockquote>{item.example}</blockquote>
        <div className="quiz">
          <div className="rubric">随堂小测</div>
          <h3>{item.question}</h3>
          {item.options.map((o, i) => (
            <button
              key={i}
              className={choice === i ? (correct ? 'good' : 'bad') : ''}
              disabled={correct}
              onClick={() => {
                answer(i);
                if (i === item.answer) pass();
              }}
            >
              <i>{i === choice ? correct ? <Check size={17} /> : <X size={17} /> : 'ABC'[i]}</i>
              {o}
            </button>
          ))}
          <p role="status" className={correct ? 'right-note' : 'wrong'}>
            {correct ? item.why : choice >= 0 ? '再想一想，可以换个选项。' : ''}
          </p>
        </div>
        <StudyButtons chars={item.chars} title={item.topic + '练习'} start={start} />
      </article>
    </Sheet>
  );
}

export function Breakdown({
  card,
  glyph,
  speed,
  close,
  read,
}: {
  card: Card;
  glyph: Glyph;
  speed: number;
  close: () => void;
  read: (a: Article) => void;
}) {
  const [current, pick] = useState(0);
  const [auto, play] = useState(false);
  const [complete, finish] = useState(false);
  const [tick, repeat] = useState(0);
  const n = glyph.strokes.length;
  const lessons = related(card.char);
  function step(i: number) {
    finish(false);
    play(false);
    pick(i);
    repeat((t) => t + 1);
  }
  return (
    <Sheet title="笔画拆解" close={close} wide>
      <div className="decompose">
        <div className="decomp-head">
          <svg viewBox="-84 -984 1192 1192" aria-label="拆分笔画" role="img">
            <g transform="scale(1 -1)">
              {auto ? (
                <Demo
                  glyph={glyph}
                  start={0}
                  single={false}
                  speed={speed}
                  onStep={pick}
                  onFinish={() => {
                    finish(true);
                    play(false);
                  }}
                />
              ) : (
                <>
                  {glyph.strokes.map((d, i) => (
                    <path d={d} key={i} fill={i < current ? '#203c36' : '#deddd7'} />
                  ))}
                  <path d={glyph.strokes[current]} fill={complete ? '#bc4834' : '#dcb6ac'} />
                  {!complete && (
                    <Animated glyph={glyph} key={tick} i={current} ms={Math.round(810 / speed)} />
                  )}
                </>
              )}
            </g>
          </svg>
          <div>
            <h2>
              {card.char} <small>{card.pinyin}</small>
            </h2>
            <p>{card.tip}</p>
            <button
              className="link"
              onClick={() => {
                if (auto) step(current);
                else {
                  finish(false);
                  pick(0);
                  play(true);
                }
              }}
            >
              {auto ? (
                <>
                  <CircleStop />
                  停止播放
                </>
              ) : (
                <>
                  <CirclePlay />
                  连起来看
                </>
              )}
            </button>
          </div>
        </div>
        <div className="step-row">
          <button className="icon" aria-label="上一笔" disabled={!current} onClick={() => step(current - 1)}>
            <ChevronLeft />
          </button>
          <span>
            第 {current + 1} / {n} 笔
          </span>
          <button
            className="icon"
            aria-label="下一笔"
            disabled={current === n - 1}
            onClick={() => step(current + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="stroke-cells">
          {glyph.strokes.map((d, i) => (
            <button
              key={i}
              aria-label={'重播第 ' + (i + 1) + ' 笔'}
              aria-pressed={i === current}
              onClick={() => step(i)}
            >
              <svg viewBox="-64 -964 1152 1152" aria-hidden="true">
                <g transform="scale(1 -1)">
                  {glyph.strokes.slice(0, i).map((p, j) => (
                    <path d={p} key={j} fill="#273835" />
                  ))}
                  <path d={d} fill="#bc4834" />
                </g>
              </svg>
            </button>
          ))}
        </div>
        {lessons.length > 0 && (
          <div className="related">
            <h3>相关知识</h3>
            {lessons.map((a) => (
              <button className="link" key={a.title} onClick={() => read(a)}>
                <Layers size={17} />
                {a.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  );
}
