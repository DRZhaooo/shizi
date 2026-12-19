import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Feather,
  Images,
  Search,
  Maximize2,
  Scroll,
} from 'lucide-react';
import { type Group } from './model';
import { paintings, masterpieces, dedications, type Artwork } from './data/artworks';
import { poems } from './data/poems';
import { type Rewards, totalWorks } from './rewards';
import { Sheet } from './Sheet';
import { numerals } from './landscape';
import { looking } from './looking';
import { Detail } from './ArtImage';
import { ArtLine } from './ArtLine';
import { FindArt } from './FindArt';
import { shelfNames as tabs, shelfOf, shelves, type cabinet } from './seals';

type View = (work: Artwork) => void;
const byline = (w: Artwork) => [w.era, w.artist].filter(Boolean).join(' · ');
const name = (w: Artwork) => w.title.replace('（画心）', '');
export function Received({ works, view }: { works: Artwork[]; view: View }) {
  if (!works.length) return null;
  return (
    <div className="receipts">
      {works.map((w) => (
        <button key={w.id} className="receipt" onClick={() => view(w)}>
          <span className="receipt-pic">
            <Detail work={w} full={works.length === 1} />
          </span>
          <span>
            <small>
              {masterpieces.includes(w)
                ? '百字长卷'
                : dedications.includes(w)
                  ? tabs[2 + dedications.indexOf(w)] + '题赠'
                  : '新画入藏'}
            </small>
            <strong>{name(w)}</strong>
            <span>{byline(w)}</span>
          </span>
          <span className="view-art">
            展开赏画 <Maximize2 size={16} />
          </span>
        </button>
      ))}
    </div>
  );
}

export function PrizeLink({ stats, open }: { stats: Rewards; open: () => void }) {
  return (
    <button className="prize-link" onClick={open}>
      <Images size={18} />
      {stats.next
        ? '再写 ' + stats.next + ' 个新字，收藏《' + name(paintings[stats.earned]) + '》'
        : '千字写成，去看藏画'}
      <ChevronRight size={16} />
    </button>
  );
}

type Props = {
  stats: ReturnType<typeof cabinet>;
  reflections?: Record<string, string>;
  tab: number;
  change: (index: number) => void;
  start: (g: Group, i: number) => void;
  practice: () => void;
  view: View;
};

export function Gallery({ stats, reflections, tab, change, start, practice, view }: Props) {
  const { earned, count, scrolls, next, total } = stats;
  const [page, flip] = useState(Math.min(Math.floor(earned / 10), 9));
  const [preview, peek] = useState<Artwork>();
  const [finding, find] = useState(false);
  const select = (w: Artwork) => (stats.opened.has(w.id) ? view(w) : peek(w));
  const long = tab === 1;
  const volume = stats.volumes[tab - 2];
  const verses = [poems.唐诗, poems.宋词][tab - 2];
  const list = long ? masterpieces : paintings;
  const owned = long ? scrolls : earned;
  const complete = volume ? stats.complete[tab - 2] : owned === list.length;
  const work = volume ? dedications[tab - 2] : list[Math.min(owned, list.length - 1)];
  const lesson = looking(work);
  // A search result can come from a different shelf than the active tab.
  const previewShelf = preview ? shelfOf(preview) : 0;
  const targetVolume = stats.volumes[previewShelf - 2];
  const previewGoal = preview
    ? (shelves[previewShelf].indexOf(preview) + 1) * (previewShelf === 1 ? 100 : 10)
    : 0;
  const offset = long ? 0 : page * 10;
  const step = long ? 100 : 10;
  const progress = volume ? volume.finished : Math.min(step, count - (complete ? owned - 1 : owned) * step);
  const target = volume ? volume.chapters.length : step;
  const tip = volume
    ? complete
      ? '全卷题赠'
      : tabs[tab] + ' · 写齐十篇，收下题赠'
    : complete
      ? '全卷已藏'
      : long
        ? '百字赠长卷 · 还差 ' + (step - progress) + ' 字'
        : '下一幅 · 再写 ' + next + ' 个新字';
  function takeStep() {
    if (complete) return view(work);
    if (!volume) return practice();
    writeVerse(volume);
  }
  function writeVerse(v: Rewards['volumes'][number]) {
    const chapter = v.chapters[v.next];
    start(chapter.group, chapter.next);
  }
  return (
    <section className="gallery">
      <div className="gallery-head">
        <div className="gallery-name">
          <h1>藏画阁</h1>
          <span>
            已写 <b>{count}</b> 字　已藏 <b>{total}</b> / {totalWorks} 幅
          </span>
        </div>
        <button className="art-find" onClick={() => find(true)} aria-label="寻画">
          <Search size={18} />
          <span>寻画</span>
        </button>
        <div className="gallery-tabs" role="group" aria-label="选择画卷">
          {tabs.map((title, i) => (
            <button key={i} aria-pressed={tab === i} onClick={() => change(i)}>
              {title}
            </button>
          ))}
        </div>
      </div>
      <div key={work.id} className="gallery-hero">
        <button
          className="hero-img"
          aria-label={(complete ? '赏画' : '读画') + '《' + name(work) + '》'}
          onClick={() => select(work)}
        >
          <Detail work={work} full cover />
        </button>
        <div className="hero-info">
          <span className="hero-caption">
            {volume ? <BookOpen /> : long ? <Scroll /> : <Images />}
            {tip}
          </span>
          <h2>{name(work)}</h2>
          <span className="hero-artist">{byline(work)}</span>
          <div className="hero-meter">
            <span>
              {Array.from({ length: 10 }, (_, i) => (
                <i key={i}>
                  <b
                    style={{ width: Math.max(0, Math.min(100, 100 * ((progress * 10) / target - i))) + '%' }}
                  />
                </i>
              ))}
            </span>
            {progress} / {target} {volume ? '篇' : '字'}
          </div>
          <div className="gallery-cta">
            <button className="ink-button" onClick={takeStep}>
              {complete
                ? '展开赏画'
                : volume
                  ? volume.count
                    ? '继续写诗词'
                    : '开始写诗词'
                  : '练 ' + next + ' 个新字'}
              <ArrowRight size={18} />
            </button>
            {!complete && (
              <button className="gallery-hint" onClick={() => peek(work)}>
                <BookOpen size={18} />
                读画 · {lesson.topic}
              </button>
            )}
          </div>
        </div>
        {complete && <span className="gallery-seal">珍藏</span>}
      </div>
      <div className="gallery-info">
        {volume ? (
          <p>点诗句练字。每篇的字全部写过，就得一枚印。重复的字只需写一次。</p>
        ) : (
          <p>
            {long
              ? '每写满一百个不同的字，加赠一幅长卷。入藏后可自动展卷。'
              : '点画读赏析，练短句。每写满十个不同的字，藏一幅画。'}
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
            return (
              <button
                className={'work-tile' + (date ? ' earned' : n === owned ? ' current' : '')}
                key={w.id}
                onClick={() => select(w)}
              >
                <span className="folio-image">
                  <Detail work={w} />
                </span>
                <span className="work-title">{name(w)}</span>
                <span className="work-by">{byline(w)}</span>
                {date ? (
                  <span className="work-date">
                    <Check size={14} />
                    {reflections?.[w.id]?.trim() ? '已写随笔' : date.replaceAll('-', '.') + ' 入藏'}
                  </span>
                ) : (
                  <span className="work-date art-topic">
                    {n === owned ? '再写 ' + (goal - count) + ' 字' : goal + ' 字'} <i aria-hidden="true" />
                    {looking(w).topic}
                    <ChevronRight size={13} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {finding && (
        <FindArt close={() => find(false)} opened={stats.opened} reflections={reflections} choose={select} />
      )}
      {preview && (
        <Sheet title="读画" close={() => peek(undefined)} wide>
          <div className="preview-art">
            <div className="preview-image">
              <Detail work={preview} full />
              <span>局部</span>
            </div>
            <div className="preview-info">
              <h2>{name(preview)}</h2>
              <span>
                {byline(preview)}　·　{preview.museum}
              </span>
              <article className="preview-lesson">
                <strong>{looking(preview).topic}</strong>
                <p>{looking(preview).reading}</p>
              </article>
              <ArtLine work={preview} practiced={stats.practiced} start={start} />
              <div className="preview-threshold">
                <p>
                  {targetVolume
                    ? tabs[previewShelf] +
                      '还差 ' +
                      (targetVolume.chapters.length - targetVolume.finished) +
                      ' 篇'
                    : '再写 ' + (previewGoal - count) + ' 个新字'}
                  入藏
                </p>
                <button
                  className="link"
                  onClick={() => (targetVolume ? writeVerse(targetVolume) : practice())}
                >
                  {targetVolume ? '去写诗词' : '练基础字'} <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </Sheet>
      )}
    </section>
  );
}
