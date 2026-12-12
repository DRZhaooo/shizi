import { useId, useState, useRef, type ReactNode, type CSSProperties } from 'react';
import { ArrowRight, Check, CirclePlay, Download, Eye, EyeOff, Feather } from 'lucide-react';
import { type Group } from './model';
import type { journey } from './journey';
import { Sheet } from './Sheet';
import { Flight } from './Opening';
import {
  inkFront,
  numerals,
  painting,
  paperWidth,
  paperHeight,
  partWidth,
  piece,
  saveScroll,
  scenes,
  seam,
} from './landscape';

type Progress = ReturnType<typeof journey>;
type Start = (group: Group, index: number) => void;
type PictureProps = {
  progress: Progress;
  selected?: number;
  preview?: boolean;
  pick?: (i: number) => void;
  gain?: number;
};
const pos = (i: number) => (100 * i) / (scenes.length - 1) + '%';
const chapterName = (i: number) => '第' + numerals[i] + '章';

function Painting({ progress, selected, preview, pick, gain }: PictureProps) {
  const id = 'panorama' + useId().replace(/[^a-z0-9]/gi, '');
  const { chapters } = progress;
  const whole = preview || progress.count === progress.total;
  return (
    <div className={'paint-frame' + (whole ? ' entire' : '')}>
      <img src={painting} alt="江畔老松、白墙村舍、石桥、归帆与远山" className="ink-draft" />
      <svg className="pigments" viewBox={'0 0 ' + paperWidth + ' ' + paperHeight} aria-hidden="true">
        <defs>
          <image
            id={id}
            href={painting}
            width={paperWidth}
            height={paperHeight}
            preserveAspectRatio="xMidYMid slice"
          />
          {chapters.map((c, i) => (
            <clipPath id={id + 'part' + i} key={i}>
              <path d={piece(i)} />
            </clipPath>
          ))}
        </defs>
        {chapters.map((c, i) => {
          const height = whole ? 1 : c.count / c.total;
          const arrived = gain === i;
          const offset = height === 1 ? -26 : height === 0 ? paperHeight + 32 : paperHeight * (1 - height);
          return (
            <g key={i} clipPath={'url(#' + id + 'part' + i + ')'}>
              {selected === i && !whole && !c.complete && <use href={'#' + id} opacity=".46" />}
              <clipPath id={id + 'wash' + i}>
                <path
                  d={inkFront(i)}
                  transform={'translate(0 ' + offset + ')'}
                  className={arrived ? 'arriving-pigment' : ''}
                />
              </clipPath>
              {height > 0 && <use href={'#' + id} clipPath={'url(#' + id + 'wash' + i + ')'} />}
            </g>
          );
        })}
        {!whole && (
          <g>
            {chapters.map((c, i) =>
              !i || (c.complete && chapters[i - 1].complete) ? null : (
                <path key={i} d={seam(i)} fill="none" stroke="#fff9e8" strokeWidth="5" opacity=".92" />
              ),
            )}
            {selected !== undefined && (
              <path d={piece(selected)} fill="none" stroke="#986429" strokeWidth="4" />
            )}
          </g>
        )}
        {gain !== undefined && (
          <path className="new-piece" d={piece(gain)} fill="none" stroke="#fff7be" strokeWidth="9" />
        )}
        {pick &&
          chapters.map((_, i) => (
            <path key={i} className="piece-area" d={piece(i)} onClick={() => pick(i)} />
          ))}
      </svg>
      {pick && !whole && (
        <div className="piece-buttons">
          {chapters.map((c, i) => (
            <button
              key={i}
              aria-pressed={selected === i}
              aria-label={chapterName(i) + '，' + scenes[i][0] + '，已写' + c.count + '字'}
              onClick={() => pick(i)}
            >
              <span className={c.complete ? 'painted' : ''}>
                {c.complete ? <Check size={17} /> : numerals[i]}
              </span>
            </button>
          ))}
        </div>
      )}
      {whole && <Flight />}
      {preview && <span className="preview-caption">全卷预览</span>}
    </div>
  );
}

function SavePainting() {
  const [error, fail] = useState(false);
  return (
    <button
      className="link"
      onClick={() => {
        fail(false);
        void saveScroll().catch(() => fail(true));
      }}
    >
      <Download size={18} />
      {error ? '保存失败，重试' : '保存长卷'}
    </button>
  );
}

export function Atlas({
  progress,
  initial,
  start,
  opening,
  nextReward,
}: {
  progress: Progress;
  initial: number;
  start: Start;
  opening: () => void;
  nextReward: ReactNode;
}) {
  const roll = useRef<HTMLDivElement>(null);
  const [selected, set] = useState(initial);
  const [preview, show] = useState(false);
  const { chapters, count, total, finished } = progress;
  const current = chapters[selected];
  const { group, done, complete, next } = current;
  const all = count === total;
  const pick = (i: number) => {
    show(false);
    set(i);
    if (roll.current && roll.current.getBoundingClientRect().top < 0) {
      const still =
        document.documentElement.classList.contains('calm') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    }
  };
  return (
    <section className="atlas">
      <div className="atlas-head">
        <div className="scroll-title">
          <h1>百字山水卷</h1>
          <i>十景</i>
          <p>{nextReward}</p>
        </div>
        <div className="art-tools">
          <button className="link" onClick={opening}>
            <CirclePlay size={18} />
            重播开场
          </button>
          {all ? (
            <SavePainting />
          ) : (
            <button className="link" aria-pressed={preview} onClick={() => show(!preview)}>
              {preview ? (
                <>
                  <EyeOff />
                  返回拼图
                </>
              ) : (
                <>
                  <Eye />
                  预览全卷
                </>
              )}
            </button>
          )}
        </div>
      </div>
      <div className="silk-scroll" ref={roll}>
        <i className="roller" />
        <Painting progress={progress} selected={selected} preview={preview} pick={pick} />
        <i className="roller" />
      </div>
      <div className="chapter-focus">
        <div className="focus-id" key={selected}>
          <span>
            {chapterName(selected)}　·　{scenes[selected][0]}
          </span>
          <h2>{group.title}</h2>
        </div>
        <div className="chapter-letters" aria-label="点字单独练习">
          {[...group.chars].map((c, i) => (
            <button
              key={c}
              className={done.includes(c) ? 'already' : !complete && i === next ? 'up-next' : ''}
              onClick={() => start(group, i)}
            >
              {c}
              {done.includes(c) && <Check size={12} />}
            </button>
          ))}
        </div>
        <button className="primary" onClick={() => start(group, next)}>
          {complete ? '再练一遍' : current.count ? '继续练习' : '开始练习'}
          <ArrowRight size={18} />
        </button>
      </div>
      <div className="directory-title">
        <h2>章节目录</h2>
        <span>
          已写 <b>{count}</b> / {total} 字　·　已拼 <b>{finished}</b> / {chapters.length} 章
        </span>
      </div>
      <div className="chapters">
        {chapters.map(({ group: g, count, total, complete }, i) => (
          <button
            key={g.title}
            className="chapter-card"
            aria-pressed={selected === i}
            onClick={() => pick(i)}
          >
            <span className="chapter-window" style={{ backgroundPositionX: pos(i) }} />
            <span className="chapter-description">
              <strong>
                <i>{numerals[i]}</i>
                {g.title}
              </strong>
              {complete ? (
                <span className="finished">
                  <Check size={14} /> 已入画
                </span>
              ) : (
                <span className="chapter-meter">
                  <span>
                    <i style={{ width: (count / total) * 100 + '%' }} />
                  </span>
                  {count} / {total}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function Award({
  progress,
  index,
  start,
  view,
  close,
  children,
}: {
  progress: Progress;
  index: number;
  start: Start;
  view: () => void;
  close: () => void;
  children: ReactNode;
}) {
  const complete = progress.count === progress.total;
  const next = progress.chapters[progress.next];
  return (
    <Sheet title="山水入画" close={close} wide>
      <div className="award">
        <h2>
          {complete ? '百字写成，山河入画' : chapterName(index) + ' · ' + scenes[index][0]}
          <i>{complete ? '圆满' : '章成'}</i>
        </h2>
        <p>{scenes[index][1]}</p>
        <Painting progress={progress} gain={index} />
        <div className="award-line">
          已拼好 {progress.finished} / {scenes.length} 章　·　{progress.count} / {progress.total} 字
        </div>
        {children}
        <div className="art-tools">
          {complete ? (
            <SavePainting />
          ) : (
            <button className="link" onClick={view}>
              查看百字卷
            </button>
          )}
          {complete ? (
            <button className="primary" onClick={view}>
              欣赏全卷
            </button>
          ) : (
            <button className="primary" onClick={() => start(next.group, next.next)}>
              <Feather size={18} />
              接着练 · {next.group.title}
            </button>
          )}
        </div>
      </div>
    </Sheet>
  );
}

export function Gain({ index, progress }: { index: number; progress: Progress }) {
  const c = progress.chapters[index];
  return (
    <div className="gain" role="status">
      <div
        className="chapter-window"
        style={
          { backgroundPositionX: pos(index), '--covered': (100 * c.count) / c.total + '%' } as CSSProperties
        }
      />
      <div>
        <strong>{scenes[index][0]}</strong>　已添 {c.count} / {c.total} 字
        <span className="gain-meter">
          <i style={{ width: (c.count / c.total) * 100 + '%' }} />
        </span>
      </div>
    </div>
  );
}
