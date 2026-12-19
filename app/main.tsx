import { useEffect, useRef, useState, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BookOpen,
  ChartNoAxesColumn,
  ChevronDown,
  Feather,
  NotebookPen,
  RefreshCw,
  Settings2,
  Palette,
  ScrollText,
  Check,
  Layers,
  Mountain,
  Images,
} from 'lucide-react';
import {
  cardFor,
  common,
  clean,
  completed,
  courses,
  dictationText,
  getBook,
  key,
  pronounce,
  record,
  today,
  toggleItem,
  type Book,
  type Dictionary,
  type Group,
  type Mode,
} from './model';
import { Practice } from './Practice';
import { History, Language, Library, Settings, GroupList } from './Pages';
import './style.css';
import { Transfer } from './Transfer';
import { Offline, registerOffline } from './Offline';

import { Sheet } from './Sheet';
import { Knowledge, Reader } from './Knowledge';
import type { Article } from './data/knowledge';
import { paperFor, Papers } from './Stationery';
import { dueChars } from './schedule';
import './studio.css';
import { journey } from './journey';
import { Atlas, Award, Gain } from './Atlas';
import { Opening, shouldOpen } from './Opening';
import { numerals } from './landscape';
import './atlas.css';
import { Gallery, Received, PrizeLink } from './Gallery';
import { ArtViewer } from './ArtViewer';
import { type Artwork } from './data/artworks';
import { rewards, received, readings } from './rewards';
import { freshGroup } from './collection';
import './gallery.css';
import './art-study.css';
import { cabinet, remainingTitle } from './seals';
import { riddles } from './data/riddles';
import { lineWork, nextLine } from './art-study';
import { Inscription } from './Inscription';

const lastView = 'shizi.last-view.2.1';
const opensGallery = () => location.pathname.endsWith('/gallery.html');
function landingPage() {
  if (opensGallery()) return 6;
  try {
    return localStorage.getItem(lastView) === 'practice' ? 0 : 5;
  } catch {
    return 5;
  }
}

const navigation = [
  ['练字台', Feather],
  ['汉字库', BookOpen],
  ['知识库', ScrollText],
  ['语文练习', NotebookPen],
  ['练习记录', ChartNoAxesColumn],
  ['百字卷', Mountain],
  ['藏画阁', Images],
] as const;
function App() {
  const [book, save] = useState<Book>(getBook);
  const [dict, load] = useState<Dictionary>();
  const [error, fail] = useState(false);
  const [active, nav] = useState(landingPage);
  const [intro, showIntro] = useState(() => !opensGallery() && shouldOpen(book.calm));
  const [reward, award] = useState<number | null>(null);
  const [viewing, viewArt] = useState<Artwork>();
  const [gifts, give] = useState<Artwork[]>([]);
  const [galleryTab, turnPage] = useState(0);
  const stats = useMemo(() => cabinet(book), [book.journal]);
  const [writingTitle, writeTitle] = useState(false);
  const chooseArt = (work: Artwork) => {
    if (stats.opened.has(work.id)) viewArt(work);
  };
  const [gain, showGain] = useState<number | null>(null);
  const gainTimer = useRef(0);
  const progress = useMemo(() => journey(book.journal, courses), [book.journal]);
  const opener = intro ? <Opening close={() => showIntro(false)} calm={book.calm} /> : null;
  useEffect(() => {
    if (active !== 6 && opensGallery()) {
      try {
        history.replaceState(null, '', './');
        document.title = '拾字 · 中文练习簿';
      } catch {
        /* Navigation still works when history changes are disabled. */
      }
    }
    if (active === 5 || active === 0) {
      try {
        localStorage.setItem(lastView, active === 5 ? 'atlas' : 'practice');
      } catch {
        /* Allow a session without storage. */
      }
    }
    if (active !== 0) showGain(null);
    return () => clearTimeout(gainTimer.current);
  }, [active]);
  const [reading, read] = useState<Article>();
  const [focus, setFocus] = useState(false);
  const [modal, open] = useState<'groups' | 'settings' | 'summary' | 'papers' | null>(null);
  const [tab, choose] = useState(0);
  const [session, restart] = useState(0);
  const [notice, notify] = useState('');
  const [date, setDate] = useState(today);
  const [canSave, storing] = useState(true);
  const timer = useRef<number>(0);
  const { mode, group, index, settings, journal } = book;
  const char = group.chars[index];
  const course = courses.findIndex((g) => g.chars === group.chars && g.title === group.title);
  const high = common.findIndex((g) => g.chars === group.chars);
  const siblings = group.note ? book.custom.filter((g) => g.note === group.note) : [];
  const poetry = readings.findIndex((groups) =>
    groups.some((g) => g.title === group.title && g.chars === group.chars),
  );
  const verse = stats.volumes[poetry]?.chapters.find((c) => c.group.chars === group.chars);
  const sequence =
    poetry >= 0 ? readings[poetry] : siblings.length > 1 ? siblings : high >= 0 ? common : courses;
  const otherIndex = sequence.findIndex((g) => g.chars === group.chars);
  const legacy = /^高频字 (\d+)$/.exec(group.title);
  const fresh = useMemo(() => {
    const chars = freshGroup(book.journal, [...courses, ...common], stats.next || 10);
    return courses.find((g) => g.chars === chars) || (chars ? { title: '拾画练习', chars } : undefined);
  }, [book.journal, stats.next]);
  const painting = lineWork(group);
  const nextGroup = painting
    ? nextLine(painting)
    : fresh && (group.title === '拾画练习' || group.title === '画中练字')
      ? fresh
      : legacy
        ? common[Number(legacy[1]) % common.length]
        : sequence[(otherIndex + 1) % sequence.length];
  const paper = paperFor(book.paper);
  const due = useMemo(() => dueChars(book, date), [book.journal, book.review, date]);
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--jade', paper.ink);
    root.style.setProperty('--ground', paper.ground);
    root.dataset.season = paper.id;
    root.classList.toggle('calm', !!book.calm);
  }, [paper, book.calm]);
  const done = completed(journal[date]);
  const n = done.length;
  const goal = settings.goal;
  const groupDone = painting ? stats.practiced : new Set(done);
  const inGroup = [...group.chars].filter((c) => groupDone.has(c)).length;
  const toast = (s: string) => {
    window.clearTimeout(timer.current);
    notify(s);
    timer.current = window.setTimeout(() => notify(''), 2800);
  };
  const speak = (s: string) => pronounce(s, () => toast('暂时无法朗读，请检查中文语音或使用拼音提示'));
  useEffect(() => {
    fetch('./writing-data/index.json')
      .then((r) => r.json())
      .then((d: Dictionary) => {
        if (!d['永']) throw Error('missing index');
        if (![...group.chars].every((c) => d[c])) save((b) => ({ ...b, group: courses[0], index: 0 }));
        load(d);
      })
      .catch(() => fail(true));
    registerOffline();
    const check = () => setDate(today());
    const id = window.setInterval(check, 60000);
    window.addEventListener('focus', check);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', check);
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(book));
      storing(true);
    } catch {
      storing(false);
    }
  }, [book]);
  useEffect(() => {
    if (!focus) return;
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocus(false);
    };
    window.addEventListener('keydown', exit);
    return () => window.removeEventListener('keydown', exit);
  }, [focus]);
  const card = useMemo(() => (dict ? cardFor(char, dict, group) : null), [char, dict, group]);
  if (!dict || !card)
    return (
      <>
        {opener}
        <div className="splash">
          <img src="./mark.svg" alt="拾字" />
          {error ? (
            <>
              <p>字库未能加载，请检查网络。</p>
              <button className="primary" onClick={() => location.reload()}>
                重新加载
              </button>
            </>
          ) : (
            '正在准备字帖…'
          )}
        </div>
      </>
    );

  const patch = (change: Partial<Book>) => save((b) => ({ ...b, ...change }));
  function credit(result: Mode | 'miss') {
    setDate(today());
    const updated = record(book, char, result);
    save(updated);
    if (result === 'miss') return false;
    const after = rewards(updated.journal);
    const won = received(stats, after);
    if (won.length) {
      give(won);
      showGain(null);
      notify('');
    }
    const i = progress.chapters.findIndex((c) => c.group.chars.includes(char) && !c.done.includes(char));
    if (i < 0) {
      if (!won.length && after.count > stats.count && after.next)
        toast('累计 ' + after.count + ' 字 · 再写 ' + after.next + ' 个新字得画卷');
      return won.length > 0;
    }
    clearTimeout(gainTimer.current);
    const c = progress.chapters[i];
    if (c.count + 1 === c.total) {
      showGain(null);
      award(i);
      return true;
    }
    if (won.length) return true;
    showGain(i);
    gainTimer.current = window.setTimeout(() => showGain(null), 2100);
    return false;
  }
  function go(id: number, section = 0) {
    notify('');
    award(null);
    give([]);
    viewArt(undefined);
    writeTitle(false);
    read(undefined);
    window.speechSynthesis?.cancel();
    open(null);
    nav(id);
    choose(section);
    setFocus(false);
    window.scrollTo(0, 0);
  }
  function start(g: Group, i = 0, m: Mode = 'trace') {
    notify('');
    award(null);
    give([]);
    viewArt(undefined);
    writeTitle(false);
    read(undefined);
    window.speechSynthesis?.cancel();
    patch({ group: g, index: i, mode: m });
    restart((s) => s + 1);
    open(null);
    nav(0);
    window.scrollTo(0, 0);
    if (m === 'dictate') speak(dictationText(cardFor(g.chars[i], dict!, g)));
  }
  function next() {
    if (index === group.chars.length - 1) open('summary');
    else start(group, index + 1, mode);
  }
  function dismiss() {
    award(null);
    give([]);
    if (mode !== 'trace') next();
  }
  function startFresh() {
    setFocus(false);
    if (fresh) start(fresh);
    else go(1, 1);
  }
  function openCollection() {
    turnPage(0);
    go(6);
  }
  function inscribe(work: Artwork, letter: string) {
    const written = remainingTitle(work, book.signatures);
    const answer = riddles[work.id].key;
    if (!stats.opened.has(work.id) || answer[written.length] !== letter) return;
    const updated = record(book, letter, 'trace');
    updated.signatures = { ...book.signatures, [work.id]: written + letter };
    setDate(today());
    save(updated);
    const more = received(stats, rewards(updated.journal));
    if (more.length) give([...gifts, ...more]);
    if (written + letter === answer) writeTitle(false);
  }
  const label = course >= 0 ? '第' + numerals[course] + '章' : group.title;
  const pageProps = { book, dict, start, patch };
  return (
    <>
      {opener}
      <header>
        <div className="bar wrap">
          <button className="brand" onClick={() => go(5)} aria-label="拾字首页">
            <img src="./mark.svg" alt="" />
            拾字
          </button>
          <nav aria-label="主导航">
            {[5, 6, 0, 1, 2, 3, 4].map((i) => {
              const [title, Icon] = navigation[i];
              return (
                <button key={title} aria-current={active === i ? 'page' : undefined} onClick={() => go(i)}>
                  <Icon />
                  {title}
                  {i === 4 && due.length > 0 && (
                    <span className="due-dot" aria-label={due.length + ' 字待复习'} />
                  )}
                </button>
              );
            })}
          </nav>
          <div className="side-actions">
            <button
              className="goal"
              onClick={() => go(4)}
              aria-label={'今日练习 ' + n + ' 字，目标 ' + goal + ' 字'}
            >
              <svg width="24" height="24" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9.5" stroke="#d8e5df" />
                <circle
                  cx="12"
                  cy="12"
                  r="9.5"
                  stroke="currentColor"
                  pathLength="100"
                  strokeDasharray={Math.min(100, (100 * n) / goal) + ' 100'}
                  transform="rotate(-90 12 12)"
                />
              </svg>
              <span>
                今日 <b>{n}</b> / {goal} 字
              </span>
            </button>
            <i />
            <button className="icon palette" aria-label="四时画笺" onClick={() => open('papers')}>
              <Palette />
            </button>
            <button className="icon" aria-label="练习设置" onClick={() => open('settings')}>
              <Settings2 size={22} />
            </button>
          </div>
        </div>
      </header>
      {!canSave && <div className="alert">浏览器存储不可用，当前进度可能无法保留。</div>}
      <main className="wrap">
        {active === 5 && (
          <Atlas
            progress={progress}
            initial={course >= 0 && !progress.chapters[course].complete ? course : progress.next}
            start={(g, i) => start(g, i)}
            opening={() => showIntro(true)}
            nextReward={<PrizeLink stats={stats} open={openCollection} />}
          />
        )}
        {active === 6 && (
          <Gallery
            stats={stats}
            reflections={book.reflections}
            tab={galleryTab}
            change={turnPage}
            start={start}
            practice={startFresh}
            view={chooseArt}
          />
        )}
        {active === 0 && (
          <>
            <section className="lesson" aria-label="本组汉字">
              <button aria-label="选择练习组" className="group" onClick={() => open('groups')}>
                <span>
                  {mode === 'dictate' ? (
                    '单字听写'
                  ) : (
                    <>
                      {label}
                      {course >= 0 && (
                        <>
                          <em>·</em>
                          {group.title}
                        </>
                      )}
                    </>
                  )}
                </span>
                <ChevronDown size={17} />
              </button>
              <div className="strip">
                {[...group.chars].map((c, i) => (
                  <button
                    key={i}
                    aria-pressed={i === index}
                    aria-label={mode === 'dictate' ? '第 ' + (i + 1) + ' 字' : c}
                    onClick={() => {
                      if (i !== index) start(group, i, mode);
                    }}
                  >
                    {mode === 'dictate' ? <small>{i + 1}</small> : c}
                    {(course >= 0
                      ? progress.chapters[course].done.includes(c)
                      : painting
                        ? stats.practiced.has(c)
                        : (verse?.done || done).includes(c)) && <Check size={12} />}
                  </button>
                ))}
              </div>
              <button className="shuffle" onClick={() => start(nextGroup, 0, mode)}>
                <RefreshCw size={17} />
                换一组
              </button>
            </section>
            <Practice
              key={session}
              {...{ book, card, focus, setFocus, toast, speak, next, read }}
              grade={credit}
              star={() => {
                const favorites = toggleItem(book.favorites, char);
                patch({ favorites });
                toast(favorites.includes(char) ? '已加入汉字库的收藏' : '已取消收藏');
              }}
              changeMode={(m) => start(group, index, m)}
            />
          </>
        )}
        {active === 1 && <Library {...pageProps} initialTab={tab} />}
        {active === 2 && <Knowledge book={book} read={read} />}
        {active === 3 && <Language {...pageProps} />}
        {active === 4 && <History {...pageProps} review={() => go(1, 4)} />}
      </main>
      {reading && (
        <Reader
          item={reading}
          close={() => read(undefined)}
          start={start}
          pass={() => patch({ learned: [...new Set([...(book.learned || []), reading.title])] })}
        />
      )}
      {modal === 'papers' && (
        <Sheet title="四时画笺" close={() => open(null)}>
          <Papers {...{ book, patch }} />
        </Sheet>
      )}
      {modal === 'settings' && (
        <Sheet title="练习设置" close={() => open(null)}>
          <Settings {...{ book, patch }} />
          <Transfer
            book={book}
            dict={dict}
            onRestore={(b) => {
              save(b);
              restart((n) => n + 1);
              go(0);
              toast('已恢复备份');
            }}
          />
          <Offline />
          <a
            className="link project-link"
            href="https://github.com/DRZhaooo/shizi"
            target="_blank"
            rel="noreferrer"
          >
            拾字 v2.5 · 查看开源项目
          </a>
        </Sheet>
      )}
      {modal === 'groups' && (
        <Sheet title="选择练习组" close={() => open(null)}>
          <GroupList list={courses} book={book} start={(g, i) => start(g, i, mode)} />
          <button className="link more" onClick={() => go(1, 1)}>
            <Layers />
            常用千字和我的字帖
          </button>
        </Sheet>
      )}
      {modal === 'summary' && (
        <Sheet title="本组回顾" close={() => open(null)}>
          <div className="summary">
            {inGroup === group.chars.length && <span className="summary-seal">练习完成</span>}
            <p>
              {painting ? '这句累计已练' : '今天已练完本组'}{' '}
              <b>
                {inGroup} / {group.chars.length}
              </b>{' '}
              字
            </p>
            <div>
              {[...group.chars].map((c, i) => (
                <button
                  key={c}
                  className={groupDone.has(c) ? 'marked' : ''}
                  onClick={() => start(group, i, mode)}
                >
                  {c}
                </button>
              ))}
            </div>
            {painting && stats.opened.has(painting.id) ? (
              <button className="link" onClick={() => chooseArt(painting)}>
                <Images size={18} />
                回看《{painting.title.replace('（画心）', '')}》
              </button>
            ) : course >= 0 ? (
              <button className="link" onClick={() => go(5)}>
                <Mountain size={18} /> 百字卷 · 本章累计 {progress.chapters[course].count} / 10 字
              </button>
            ) : (
              <button
                className="link"
                onClick={() => {
                  turnPage(poetry >= 0 ? poetry + 2 : 0);
                  go(6);
                }}
              >
                <Images size={18} />
                {poetry >= 0
                  ? '回到' + (poetry ? '宋词' : '唐诗') + '卷'
                  : '藏画阁 · 已藏 ' + stats.opened.size + ' 幅'}
              </button>
            )}
            <div className="rating">
              <button className="soft" onClick={() => start(group, 0, 'dictate')}>
                整组听写
              </button>
              {group.title === '间隔复习' ? (
                <button className="primary" onClick={() => go(4)}>
                  查看复习
                </button>
              ) : (
                <button className="primary" onClick={() => start(nextGroup, 0, mode)}>
                  下一组
                </button>
              )}
            </div>
          </div>
        </Sheet>
      )}
      {reward !== null && (
        <Award
          progress={progress}
          index={reward}
          close={dismiss}
          view={() => go(5)}
          start={(g, i) => {
            setFocus(false);
            start(g, i);
          }}
        >
          <Received works={gifts} view={chooseArt} />
        </Award>
      )}
      {reward === null && gifts.length > 0 && (
        <Sheet title="新画入藏" close={dismiss} wide>
          <div className="award art-award">
            <h2>
              已写 {stats.count} 字，新藏 {gifts.length} 幅画<i>入藏</i>
            </h2>
            <Received works={gifts} view={chooseArt} />
            <div className="art-tools">
              <button className="link" onClick={openCollection}>
                查看藏画阁
              </button>
              <button
                className="primary"
                onClick={() => {
                  give([]);
                  next();
                }}
              >
                继续练习
              </button>
            </div>
          </div>
        </Sheet>
      )}
      {viewing && stats.opened.has(viewing.id) && (
        <>
          <ArtViewer
            debut={gifts.includes(viewing)}
            work={viewing}
            close={() => viewArt(undefined)}
            onTitle={() => writeTitle(true)}
            titleStarted={!!remainingTitle(viewing, book.signatures)}
            lineActions={{
              practiced: stats.practiced,
              start: (g, i) => {
                setFocus(false);
                start(g, i);
              },
            }}
            reflection={book.reflections?.[viewing.id] || ''}
            onReflect={(text) => patch({ reflections: { ...book.reflections, [viewing.id]: text } })}
            canSave={canSave}
            canPractice={!!clean(book.reflections?.[viewing.id] || '', dict)}
            onPractice={(text) => {
              const note = text || viewing.title + '。' + viewing.note;
              setFocus(false);
              start({ title: '画中练字', chars: clean(note, dict).slice(0, 10), note });
            }}
          />
          {writingTitle && (
            <Inscription
              work={viewing}
              written={remainingTitle(viewing, book.signatures)}
              settings={settings}
              dict={dict}
              close={() => writeTitle(false)}
              sign={(letter) => inscribe(viewing, letter)}
            />
          )}
        </>
      )}
      {gain !== null && !notice && <Gain key={progress.count} index={gain} progress={progress} />}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
