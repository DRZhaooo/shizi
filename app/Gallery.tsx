import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Feather,
  Images,
  LockKeyhole,
  Maximize2,
  Scroll,
} from 'lucide-react';
import { type Group } from './model';
import { type Artwork } from './data/artworks';
import { poems } from './data/poems';
import { totalWorks } from './rewards';
import { Sheet } from './Sheet';
import { numerals } from './landscape';
import { SealedScroll } from './SealedScroll';
import {
  variant,
  type Cabinet,
  shelfNames as tabs,
  shelfOf,
  shelves,
  numberOf,
  shortTitle as name,
} from './seals';
type View = (work: Artwork) => void;
const byline = (w: Artwork) => [w.era, w.artist].filter(Boolean).join(' · ');
function Detail({ work, full = false }: { work: Artwork; full?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <span className="unloaded">联网后可看画</span>
  ) : (
    <img
      alt=""
      src={'./art/' + (full ? '' : 'thumb/') + work.id + '.webp'}
      style={{ objectPosition: work.position + '% center' }}
      onError={() => setFailed(true)}
    />
  );
}
function sealedLabel(work: Artwork) {
  const shelf = shelfOf(work);
  return shelf > 1 ? tabs[shelf] + '题赠' : tabs[shelf] + ' · ' + numberOf(work);
}
const action = (work: Artwork, stats: Cabinet) =>
  stats.partial.has(work) ? '还差一字开卷' : shelfOf(work) === 0 ? '补一字开卷' : '补两字开卷';
export function Received({ works, view, stats }: { works: Artwork[]; view: View; stats: Cabinet }) {
  if (!works.length) return null;
  return (
    <div className="receipts">
      {works.map((w) => {
        const open = stats.opened.has(w.id);
        return (
          <button key={w.id} className="receipt" onClick={() => view(w)}>
            <span className={'receipt-pic' + (open ? '' : ' unopened')}>
              {open ? (
                <Detail work={w} full={works.length === 1} />
              ) : (
                <SealedScroll ready variant={variant(w)} />
              )}
            </span>
            <span>
              <small>{sealedLabel(w)}</small>
              <strong>{open ? name(w) : action(w, stats)}</strong>
              <span>{open ? byline(w) : '可留在藏画阁，稍后再题'}</span>
            </span>
            <span className="view-art">
              {open ? (
                <>
                  展开赏画
                  <Maximize2 size={16} />
                </>
              ) : (
                <>
                  题名
                  <Feather size={17} />
                </>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function PrizeLink({ stats, open }: { stats: Cabinet; open: () => void }) {
  return (
    <button className="prize-link" onClick={open}>
      <Images size={18} />
      {stats.pending.length
        ? stats.pending.length + ' 幅画待题名，去开卷'
        : stats.next
          ? '再写 ' + stats.next + ' 个新字，得一幅画卷'
          : '千字写成，去看藏画'}
      <ChevronRight size={16} />
    </button>
  );
}

type Props = {
  stats: Cabinet;
  tab: number;
  change: (index: number) => void;
  start: (g: Group, i: number) => void;
  practice: () => void;
  view: View;
};

export function Gallery({ stats, tab, change, start, practice, view }: Props) {
  const { earned, count, scrolls, next, pending, opened } = stats;
  const [page, flip] = useState(Math.min(Math.floor(Math.max(0, earned - 1) / 10), 9));
  const [preview, peek] = useState<Artwork>();
  const long = tab === 1;
  const volume = stats.volumes[tab - 2];
  const verses = [poems.唐诗, poems.宋词][tab - 2];
  const list = shelves[tab];
  const owned = long ? scrolls : earned;
  const complete = volume ? stats.complete[tab - 2] : owned === list.length;
  const waiting = pending.find((w) => list.includes(w));
  const work = waiting || list[volume ? 0 : Math.min(owned, list.length - 1)];
  const offset = long ? 0 : page * 10;
  const step = long ? 100 : 10;
  const progress = volume ? volume.finished : Math.min(step, count - (complete ? owned - 1 : owned) * step);
  const target = volume ? volume.chapters.length : step;
  const tip = waiting
    ? sealedLabel(work) + ' · 待题名'
    : complete
      ? '本卷已集齐'
      : volume
        ? tabs[tab] + ' · 写齐十篇，收下题赠'
        : long
          ? '百字赠长卷 · 还差 ' + (step - progress) + ' 字'
          : '十字一画 · 还差 ' + next + ' 个新字';
  function takeStep() {
    if (waiting || complete) return view(work);
    if (!volume) return practice();
    const chapter = volume.chapters[volume.next];
    start(chapter.group, chapter.next);
  }
  const reveal = opened.has(work.id);
  return (
    <section className="gallery">
      <div className="gallery-head">
        <div className="gallery-name">
          <h1>藏画阁</h1>
          <span>
            已写 <b>{count}</b> 字　入藏 <b>{opened.size}</b> / {totalWorks} 幅
          </span>
        </div>
        <div className="gallery-tabs" role="group" aria-label="选择画卷">
          {tabs.map((title, i) => (
            <button
              key={i}
              aria-pressed={tab === i}
              aria-description={pending.some((w) => shelves[i].includes(w)) ? '有画待题名' : undefined}
              onClick={() => change(i)}
            >
              {title}
              {pending.some((w) => shelves[i].includes(w)) && <span className="ink-dot" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
      <div key={work.id} className={'gallery-hero' + (reveal ? '' : ' sealed-hero')}>
        {reveal ? (
          <div className="hero-img">
            <Detail work={work} full />
          </div>
        ) : (
          <div className="hero-scroll">
            <SealedScroll variant={variant(work)} ready={!!waiting} />
          </div>
        )}
        <div className="hero-info">
          <span className="hero-caption">
            {volume ? <BookOpen /> : long ? <Scroll /> : <Images />}
            {tip}
          </span>
          <h2>
            {reveal
              ? name(work)
              : waiting
                ? action(work, stats)
                : volume
                  ? '诗中藏画'
                  : long
                    ? '百字藏长卷'
                    : '画藏字里'}
          </h2>
          <span className="hero-subtitle">
            {reveal
              ? byline(work)
              : waiting
                ? '看线索，亲手补全画名。'
                : long || volume
                  ? '得卷后，写出画名中的两个字。'
                  : '写满十个新字，再补一个字开卷。'}
          </span>
          {!waiting && (
            <div className="hero-meter">
              <span>
                {Array.from({ length: 10 }, (_, i) => (
                  <i key={i}>
                    <b
                      style={{
                        width: Math.max(0, Math.min(100, 100 * ((progress * 10) / target - i))) + '%',
                      }}
                    />
                  </i>
                ))}
              </span>
              {progress} / {target} {volume ? '篇' : '字'}
            </div>
          )}
          <div className="hero-buttons">
            <button className="ink-button" onClick={takeStep}>
              {waiting
                ? '题名开卷'
                : complete
                  ? '展开赏画'
                  : volume
                    ? volume.count
                      ? '继续写诗词'
                      : '开始写诗词'
                    : '练这 ' + next + ' 个字'}
              <ArrowRight size={18} />
            </button>
            {waiting && !volume && next > 0 && (
              <button className="write-more" onClick={practice}>
                再练 {next} 字
              </button>
            )}
          </div>
        </div>
        <span className="gallery-seal">{reveal ? '珍藏' : waiting ? '待题' : '未启'}</span>
      </div>
      {pending.length > 0 && (
        <div className="seal-queue">
          <span>待题名 · {pending.length} 幅</span>
          <div>
            {pending.map((w) => (
              <button key={w.id} onClick={() => view(w)}>
                {sealedLabel(w)}
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="gallery-info">
        {volume ? (
          <p>点诗句练字。每篇的字全部写过，就得一枚印。重复的字只需写一次。</p>
        ) : (
          <p>
            {long
              ? '每满一百个不同的字，多得一幅长卷。题名可以分两次写。'
              : '描红、临写或听写成功都算。重复的字只计一次，题名写的新字也算。'}
          </p>
        )}
        {tab === 0 && (
          <div className="page-turn">
            <button aria-label="上一册" disabled={!page} onClick={() => flip(page - 1)}>
              <ChevronLeft />
            </button>
            <select aria-label="翻阅画册" value={page} onChange={(e) => flip(Number(e.target.value))}>
              {[...numerals].map((n, i) => (
                <option key={i} value={i}>
                  第{n}册 · {i * 100 + 10}–{i * 100 + 100} 字
                </option>
              ))}
            </select>
            <button aria-label="下一册" disabled={page === 9} onClick={() => flip(page + 1)}>
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      {volume ? (
        <div className="verse-grid">
          {volume.chapters.map((chapter, i) => {
            const { title, author, line, note } = verses[i];
            return (
              <button key={title} onClick={() => start(chapter.group, chapter.next)} className="verse-tile">
                <span className="verse-label">
                  <span>
                    {numerals[i]}　{author}《{title}》
                  </span>
                  {chapter.complete ? (
                    <i>已成</i>
                  ) : (
                    <span>
                      {chapter.count} / {chapter.total} 字
                    </span>
                  )}
                </span>
                <strong>{line}</strong>
                <span className="reading-note">{note}</span>
                <span className="write-verse">
                  <Feather size={15} />
                  {chapter.complete ? '重温诗句' : chapter.count ? '继续练习' : '写这一句'}
                  <ChevronRight size={14} />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className={'folio' + (long ? ' handscrolls' : '')} key={tab + '-' + page}>
          {list.slice(offset, offset + 10).map((w, i) => {
            const n = offset + i;
            const goal = (n + 1) * step;
            const date = stats.dates[goal / 10 - 1];
            const open = opened.has(w.id);
            const ready = !!date && !open;
            return (
              <button
                className={
                  'work-tile' + (open ? ' earned' : ready ? ' ready' : n === owned ? ' current' : '')
                }
                key={w.id}
                onClick={() => (date ? view(w) : peek(w))}
              >
                {open ? (
                  <>
                    <span className="folio-image">
                      <Detail work={w} />
                      <span className="gallery-seal">入藏</span>
                    </span>
                    <span className="work-title">{name(w)}</span>
                    <span className="work-by">{byline(w)}</span>
                    <span className="work-date">
                      <Check size={14} />
                      {date.replaceAll('-', '.')} 得卷
                    </span>
                  </>
                ) : (
                  <>
                    <span className={'folio-image unopened cloth-' + variant(w)}>
                      {ready ? (
                        <SealedScroll variant={variant(w)} ready />
                      ) : (
                        <span className="book-spine">第{numerals[i]}轴</span>
                      )}
                      <span className="work-goal">
                        {ready ? <Feather size={14} /> : <LockKeyhole size={13} />}
                        {goal} 字
                      </span>
                    </span>
                    <span className="work-title">
                      {ready ? action(w, stats) : n === owned ? '下一卷' : long ? '百字长卷' : '十字画卷'}
                    </span>
                    <span className="work-by">{ready ? '题名开卷 ›' : '再写 ' + (goal - count) + ' 字'}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
      {preview && (
        <Sheet title="画卷未启" close={() => peek(undefined)}>
          <div className="preview-art">
            <div className="unopened">
              <SealedScroll variant={variant(preview)} />
            </div>
            <h2>{sealedLabel(preview)}</h2>
            <p>再写 {(list.indexOf(preview) + 1) * step - count} 个新字就能拿到这卷画。</p>
            <p>到时会给你一句线索，{long ? '补齐两个字' : '补上一个字'}，就能看见整幅画。</p>
            <button className="primary" onClick={practice}>
              先练 {next} 个新字
              <ArrowRight size={18} />
            </button>
          </div>
        </Sheet>
      )}
    </section>
  );
}
