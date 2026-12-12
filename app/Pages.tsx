import { Review } from './Review';
import { useMemo, useState } from 'react';
import { Bookmark, BookOpen, Check, FilePenLine, Inbox, ListRestart, Search, X } from 'lucide-react';
import {
  cardFor,
  clean,
  common,
  completed,
  courses,
  today,
  type Book,
  type Dictionary,
  type Group,
  type Mode,
} from './model';

type Start = (group: Group, index?: number, mode?: Mode) => void;
type Props = { book: Book; dict: Dictionary; start: Start };
const norm = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[üǖǘǚǜ]/g, 'v')
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s]/g, '');
function GlyphList({
  chars,
  title,
  dict,
  start,
  mode,
  remove,
}: {
  chars: string;
  title: string;
  dict: Dictionary;
  start: Start;
  mode?: Mode;
  remove?: (c: string) => void;
}) {
  return (
    <div className="tiles">
      {[...chars].map((c, i) => (
        <div className="tile" key={c}>
          <button
            onClick={() =>
              start({ title, chars: chars.slice(i - (i % 10), i - (i % 10) + 10) }, i % 10, mode)
            }
          >
            <strong>{c}</strong>
            <span>{dict[c]?.pinyin}</span>
          </button>
          {remove && (
            <button className="remove" aria-label={'移除' + c} onClick={() => remove(c)}>
              <X size={15} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function GroupList({ list, book, start }: { list: Group[]; book: Book; start: Start }) {
  const all = useMemo(
    () => new Set(Object.values(book.journal).flatMap((day) => completed(day))),
    [book.journal],
  );
  return (
    <div className="collection">
      {list.map((g, i) => {
        const n = [...g.chars].filter((c) => all.has(c)).length;
        const current = book.group.chars === g.chars && book.group.note === g.note;
        return (
          <button
            key={i}
            className={current ? 'chosen' : ''}
            onClick={() => start(g, current ? book.index : 0)}
          >
            <span>
              {g.title}{' '}
              <small>
                {n} / {g.chars.length}
              </small>
            </span>
            <span className="samples">{g.chars}</span>
          </button>
        );
      })}
    </div>
  );
}
export function Library({
  book,
  dict,
  start,
  patch,
  initialTab = 0,
}: Props & { patch: (p: Partial<Book>) => void; initialTab?: number }) {
  const [tab, tabTo] = useState(initialTab);
  const [search, find] = useState('');
  const keys = useMemo(() => Object.keys(dict), [dict]);
  const chars = clean(search, dict);
  const query = norm(search);
  const results = chars || (query ? keys.filter((c) => norm(dict[c].pinyin) === query).join('') : '');
  const tabs = ['主题课', '常用千字', '我的字帖', '收藏', '复习本'];
  const set = tab === 3 ? book.favorites : book.review;
  const chunks: string[] = chars.match(/.{1,10}/gu) || [];
  function create() {
    const groups = chunks.map((s, i) => ({
      chars: s,
      title: s.slice(0, 4) + (chunks.length > 1 ? ' · ' + (i + 1) : ''),
      note: search.trim(),
    }));
    patch({ custom: [...groups, ...book.custom.filter((g) => g.note !== search.trim())] });
    start(groups[0]);
  }
  return (
    <section className="page">
      <div className="heading">
        <h1>汉字库</h1>
        <span>共 {keys.length.toLocaleString('zh-CN')} 字</span>
      </div>
      <div className="searchbar">
        <Search />
        <input
          type="search"
          aria-label="找字或自建字帖"
          value={search}
          maxLength={100}
          placeholder="输入汉字、拼音，或粘贴一句话做成字帖"
          onChange={(e) => find(e.target.value)}
        />
        {search && (
          <button className="icon" onClick={() => find('')} aria-label="清空搜索">
            <X />
          </button>
        )}
      </div>
      {!query && tab === 1 && (
        <p className="muted" style={{ marginBottom: 18 }}>
          按笔画数由少到多排列，每组十字。
        </p>
      )}
      {query ? (
        <>
          {results ? (
            <>
              <div className="heading">
                <span>
                  找到 {results.length} 个字
                  {chars && chunks.length > 1 ? '，将分为 ' + chunks.length + ' 组' : ''}
                </span>
                {chars && (
                  <button className="primary" onClick={create}>
                    保存并练习
                  </button>
                )}
              </div>
              <GlyphList title="查字练习" {...{ dict, start }} chars={results} />
            </>
          ) : (
            <div className="empty">
              <Search />
              试试输入一个汉字，或不带声调的拼音，如 yong。
            </div>
          )}
        </>
      ) : (
        <>
          <div className="subtabs">
            {tabs.map((t, i) => (
              <button key={t} aria-pressed={tab === i} onClick={() => tabTo(i)}>
                {t}
              </button>
            ))}
          </div>
          {tab === 0 || tab === 1 ? (
            <GroupList list={tab ? common : courses} book={book} start={start} />
          ) : tab === 2 ? (
            book.custom.length ? (
              <GroupList list={book.custom} book={book} start={start} />
            ) : (
              <div className="empty">
                <FilePenLine />
                在上面输入一句你想写的话，就能做成自己的字帖。
              </div>
            )
          ) : !set ? (
            <div className="empty">
              {tab === 3 ? <Bookmark /> : <ListRestart />}
              {tab === 3
                ? '点范字右上角的书签，把想练的字放在这里。'
                : '临写或听写时选「再练一次」，这个字就会收在这里。'}
            </div>
          ) : (
            <>
              <div className="heading">
                <span>
                  共 {set.length} 字{tab === 4 ? '，听写自评正确后自动移出' : ''}
                </span>
                <button
                  className="primary"
                  onClick={() =>
                    start({ title: tabs[tab], chars: set.slice(0, 10) }, 0, tab === 3 ? 'trace' : 'dictate')
                  }
                >
                  {tab === 3 ? '开始练习' : '开始听写'}
                </button>
              </div>
              <GlyphList
                title={tabs[tab]}
                dict={dict}
                start={start}
                chars={set}
                mode={tab === 4 ? 'dictate' : 'trace'}
                remove={(c) =>
                  patch(tab === 3 ? { favorites: set.replace(c, '') } : { review: set.replace(c, '') })
                }
              />
            </>
          )}
        </>
      )}
    </section>
  );
}

const subjects = [
  [
    '日常沟通',
    '朋友约你周末去爬山，你已经有安排了。怎么婉拒，又让对方知道你想下次再约？',
    ['回应邀请', '说明原因', '另约时间'],
    '谢谢你想着我！周六我得陪家人去复诊，这次就不去了。下周日你有空吗？我们可以去走走。',
    '说清楚哪一天有空，比只说“下次吧”更容易约成。',
  ],
  [
    '叙述经过',
    '刚刚差点错过一趟车。用三句话告诉朋友发生了什么。',
    ['交代起因', '写出转折', '说明结果'],
    '我看错了发车时间，赶到车站时离开车只剩三分钟。好在检票口就在进站口旁边，我赶紧跑了过去。刚坐下，车就开了。',
    '用“三分钟”这样具体的细节，让对方也能感到当时的紧张。',
  ],
  [
    '说清理由',
    '大家打算把每周一次的讨论改成每天一次。你不同意，会怎么说？',
    ['肯定目标', '解释顾虑', '给出建议'],
    '及时沟通确实能少走弯路。不过每天都开会，大家就很难留出整段时间备课。不如每天在群里报个进度，周五集中讨论难题。',
    '先说你们都在意什么，再用具体后果解释顾虑。',
  ],
  [
    '教学反馈',
    '学生背了很多单词，写作文时还是用不出来。请给家长一段具体的学习反馈。',
    ['描述观察', '举个例子', '下一步怎么练'],
    '小林能认出新词，但写作时还不太会用。比如他知道“改善”的意思，却不知道可以说“改善睡眠”。这周我们每天挑三个词，各写一句和生活有关的话。',
    '把“基础差”换成你亲眼看见的表现，再给出一项能执行的练习。',
  ],
  [
    '咨询答复',
    '学生问选课时应该优先考虑兴趣还是成绩。请用一段话解释你的建议。',
    ['先给建议', '说明条件', '举例说明'],
    '建议先看目标专业要求哪些课，再结合兴趣和成绩选。比如想读工程，就要先确认学校对数学和物理有什么要求。如果两门选修课都符合要求，可以优先选自己愿意钻研的那一门。',
    '一句话只做一件事。先给判断，再说这个判断在什么条件下成立。',
  ],
  [
    '精简句子',
    '把“那个，我就是觉得这个事情的话，我们可能还是需要稍微再看一下时间”改成一句明确的请求。',
    ['说清事情', '给出动作', '约定时间'],
    '请在今天下班前再确认一下周五的上课时间。',
    '去掉口头填充词，补上要核对的具体事项和截止时间。',
  ],
];
export function Language({ book, dict, start, patch }: Props & { patch: (p: Partial<Book>) => void }) {
  const [n, set] = useState(0);
  const [answer, reveal] = useState(false);
  const [label, task, steps, sample, tip] = subjects[n] as [string, string, string[], string, string];
  const draft = book.drafts[label] || '';
  const [selection, choose] = useState('');
  const chars = clean(draft + (answer ? sample : ''), dict);
  return (
    <section className="page language">
      <div className="heading">
        <h1>语文练习</h1>
        <span>把会说的话写清楚</span>
      </div>
      <div className="subtabs">
        {subjects.map(([s], i) => (
          <button
            key={i}
            aria-pressed={n === i}
            onClick={() => {
              set(i);
              reveal(false);
              choose('');
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="paper exercise">
        <h2>{task}</h2>
        <ol>
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <textarea
          aria-label="我的表达"
          maxLength={600}
          value={draft}
          onChange={(e) => {
            patch({ drafts: { ...book.drafts, [label]: e.target.value } });
            choose('');
          }}
          placeholder="像发消息一样，先写下你平常会说的话。"
        />
        <div className="heading">
          <span>{draft.length} / 600 字</span>
          <button
            className="primary"
            onClick={() => {
              reveal(!answer);
              choose('');
            }}
          >
            {answer ? '收起示例' : '对照示例'}
          </button>
        </div>
        {answer && (
          <div className="sample">
            <h3>参考表达</h3>
            <p>{sample}</p>
            <h3>改写提示</h3>
            <p>{tip}</p>
          </div>
        )}
        {!!chars && (
          <div className="pick">
            <div className="heading">
              <span>选出提笔想不起来的字</span>
              <button
                className="soft"
                disabled={!selection}
                onClick={() => start({ title: label, chars: selection }, 0)}
              >
                手写练习 {selection.length}/10
              </button>
            </div>
            <div>
              {[...chars].map((c) => (
                <button
                  key={c}
                  aria-pressed={selection.includes(c)}
                  disabled={!selection.includes(c) && selection.length === 10}
                  onClick={() => choose(selection.includes(c) ? selection.replace(c, '') : selection + c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
export function History({ book, dict, start, review }: Props & { review: () => void }) {
  const days = Object.keys(book.journal).sort().reverse();
  const recent = days.map((d) => [d, completed(book.journal[d]).join('')]).filter(([, s]) => s.length);
  return (
    <section className="page">
      <div className="heading">
        <h1>练习记录</h1>
        <button className="soft" onClick={review}>
          <ListRestart size={18} />
          复习本 · {book.review.length}
        </button>
      </div>
      <Review book={book} start={start} />
      <p className="muted">描红完成或自评写对，计入当天练习。同一个字每天只计一次。记录保存在当前浏览器。</p>
      {recent.length ? (
        recent.map(([date, s]) => (
          <section key={date} className="entry">
            <div className="heading">
              <h3>{date === today() ? '今天' : date}</h3>
              <span>{s.length} 字</span>
            </div>
            <GlyphList title="回顾练习" {...{ start, dict }} chars={s} />
          </section>
        ))
      ) : (
        <div className="empty">
          <Inbox />
          写完一个字，你就能在这里回顾。
          <button className="link" onClick={() => start(book.group, book.index, book.mode)}>
            <BookOpen />
            回去练字
          </button>
        </div>
      )}
    </section>
  );
}

export function Settings({ book, patch }: { book: Book; patch: (p: Partial<Book>) => void }) {
  const s = book.settings;
  const options = [
    { key: 'goal', label: '每日目标', values: [5, 10, 15, 20], labels: ['5 字', '10 字', '15 字', '20 字'] },
    {
      key: 'grid',
      label: '书写格',
      values: ['米字格', '田字格', '方格'],
      labels: ['米字格', '田字格', '方格'],
    },
    { key: 'width', label: '笔迹粗细', values: [1, 2, 3], labels: ['细', '中', '粗'] },
    { key: 'speed', label: '笔顺演示', values: [0.6, 1, 1.5], labels: ['慢速', '正常', '快速'] },
  ] as const;
  return (
    <div className="preferences">
      {options.map((o) => (
        <div className="option" key={o.key}>
          <h3>{o.label}</h3>
          <div>
            {o.values.map((v, i) => (
              <button
                key={v}
                aria-pressed={s[o.key] === v}
                onClick={() => patch({ settings: { ...s, [o.key]: v } })}
              >
                {s[o.key] === v && <Check size={15} />}
                {o.labels[i]}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button
        role="switch"
        aria-checked={s.penOnly}
        className="pen-toggle"
        onClick={() => patch({ settings: { ...s, penOnly: !s.penOnly } })}
      >
        仅用 Apple Pencil 书写
        <i />
      </button>
      <p className="muted">
        开启后，手掌和手指触碰方格都不会落笔。鼠标仍可用。进度保存在当前浏览器，换设备前请先导出备份。
      </p>
      <a className="link" href="./writing-data/credits.txt" target="_blank" rel="noreferrer">
        字库来源与许可
      </a>
    </div>
  );
}
