import { useState } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { type Artwork } from './data/artworks';
import { type Book } from './model';
import { type Filter, findArt } from './art-study';
import { shelfNames, shelfOf, numberOf } from './seals';
import { looking } from './looking';
import { Detail } from './ArtImage';
import { Sheet } from './Sheet';

type Props = {
  close: () => void;
  opened: Set<string>;
  reflections: Book['reflections'];
  choose: (work: Artwork) => void;
};
const filters: Filter[] = ['全部', '已入藏', '有随笔'];

export function FindArt({ close, opened, reflections, choose }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('全部');
  const matches = findArt(query, filter, opened, reflections);
  return (
    <Sheet title="寻画" close={close} wide>
      <section className="art-search">
        <div className="art-query">
          <Search size={18} />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="画名、作者、技法或随笔"
            aria-label="搜索藏画阁"
            value={query}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur();
            }}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button aria-label="清空搜索" onClick={() => setQuery('')}>
              <X size={18} />
            </button>
          )}
        </div>
        <div className="art-filters" role="group" aria-label="筛选画作">
          {filters.map((f) => (
            <button key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
          <small role="status">{matches.length} 幅</small>
        </div>
        <div className="art-hits" key={filter + ':' + query}>
          {matches.length ? (
            matches.map((w) => {
              const shelf = shelfOf(w);
              const note = reflections?.[w.id]?.trim();
              return (
                <button key={w.id} onClick={() => choose(w)}>
                  <span className="art-hit-pic">
                    <Detail work={w} />
                  </span>
                  <span className="art-hit-copy">
                    <strong>{w.title.replace('（画心）', '')}</strong>
                    <span>
                      {w.era} · {w.artist}　{looking(w).topic}
                    </span>
                    {note && <em>{note}</em>}
                  </span>
                  <small>{opened.has(w.id) ? '已入藏' : shelf >= 2 ? shelfNames[shelf] : numberOf(w)}</small>
                  <ChevronRight size={16} />
                </button>
              );
            })
          ) : (
            <div className="art-empty">
              <p>
                {query
                  ? '没找到相符的画。'
                  : filter === '有随笔'
                    ? '入藏后点「写一句」，随笔就会留在这里。'
                    : '写满十个不同的字，第一幅画就会入藏。'}
              </p>
              <button
                className="link"
                onClick={() => {
                  setFilter('全部');
                  setQuery('');
                }}
              >
                看全部画作
              </button>
            </div>
          )}
        </div>
      </section>
    </Sheet>
  );
}
