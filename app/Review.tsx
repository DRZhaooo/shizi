import { useId, useMemo, useState } from 'react';
import { Check, ChevronDown, Headphones } from 'lucide-react';
import { today, type Book, type Group, type Mode } from './model';
import { reviewPlan, streak } from './schedule';
import './review.css';

type Props = { book: Book; start: (group: Group, index?: number, mode?: Mode) => void };
type Plan = ReturnType<typeof reviewPlan>;

function Week({ week }: Pick<Plan, 'week'>) {
  const id = useId();
  const scale = Math.max(1, ...week.map((d) => d.count));
  const heights = week.map((d) => (100 * d.count) / scale);
  const path = heights.reduce((line, height, i) => {
    if (!i) return 'M50 ' + (100 - height);
    const mid = i * 100;
    return (
      line +
      ' C' +
      mid +
      ' ' +
      (100 - heights[i - 1]) +
      ' ' +
      mid +
      ' ' +
      (100 - height) +
      ' ' +
      (mid + 50) +
      ' ' +
      (100 - height)
    );
  }, '');

  return (
    <div className="rv-chart" role="group" aria-label="近七天每天练过的字数">
      <svg viewBox="0 0 700 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor="var(--jade)" stopOpacity=".2" />
            <stop offset="1" stopColor="var(--jade)" stopOpacity=".025" />
          </linearGradient>
        </defs>
        <path d={path + ' V100 H50Z'} fill={'url(#' + id + ')'} />
        <path
          className="rv-brush"
          d={path}
          pathLength={1}
          fill="none"
          stroke="var(--jade)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {week.map(({ date, count }, i) => (
        <div key={date} aria-label={date + ' 练了 ' + count + ' 字'} role="img">
          <b style={{ bottom: heights[i] + '%' }}>{count}</b>
          <span>{i === 6 ? '今天' : date.slice(5).replace('-', '/')}</span>
        </div>
      ))}
    </div>
  );
}

function Queue({ plan, start }: Pick<Props, 'start'> & { plan: Plan }) {
  const [page, setPage] = useState(0);
  const [show, reveal] = useState(false);
  const { chars, first, retry, nextDay } = plan;
  const total = chars.length;
  const groups = Math.ceil(total / 10);
  const offset = Math.min(page, Math.max(0, groups - 1)) * 10;
  const group = { title: '间隔复习', chars: chars.slice(offset, offset + 10) };
  const frequency = total - first - retry;
  const pieces = [
    retry && '复习本 ' + retry + ' 字',
    first && '首次听写 ' + first + ' 字',
    frequency && '间隔复习 ' + frequency + ' 字',
  ].filter(Boolean);

  return (
    <section className="rv-queue" aria-label="今日复习">
      <div className="rv-row">
        <h2>今日复习</h2>
        <strong>{total} 字</strong>
      </div>
      {total ? (
        <>
          <p>{pieces.join(' · ')}</p>
          {groups > 1 && (
            <div className="rv-group">
              <select
                aria-label="选择复习组"
                value={offset / 10}
                onChange={(e) => setPage(Number(e.target.value))}
              >
                {Array.from({ length: groups }, (_, i) => (
                  <option key={i} value={i}>
                    第 {i + 1} 组　{10 * i + 1} – {Math.min(total, 10 * i + 10)} 字
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden size={18} />
            </div>
          )}
          <div className="rv-actions">
            <button className="primary" onClick={() => start(group, 0, 'dictate')}>
              <Headphones size={19} />
              开始听写
            </button>
            <button className="link" aria-expanded={show} onClick={() => reveal(!show)}>
              {show ? '收起字单' : '查看字单'}
            </button>
          </div>
          {show && (
            <div className="rv-chars" aria-label="点选单字描红">
              {[...group.chars].map((c, i) => (
                <button key={c} aria-label={'描红' + c} onClick={() => start(group, i, 'trace')}>
                  {c}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="rv-clear">
          {nextDay ? (
            <>
              今天没有待复习的字。
              <br />
              下次复习在 {Number(nextDay.slice(5, 7))} 月 {Number(nextDay.slice(8))} 日。
            </>
          ) : (
            '今天练过的字，明天可以在这里听写。'
          )}
        </p>
      )}
      <details>
        <summary>复习时间怎么算？</summary>
        <p>
          复习本里的字优先。描红或临写后，第二天试着听写。听写通过后，依次隔 1、3、7、14、30 天再练，之后每 30
          天一次。提前练习不推迟日期，写错就从第一轮重新开始。
        </p>
      </details>
    </section>
  );
}

// Four small carved botanical marks. Keep the art separate from the count so
// the same information remains accessible without color or motion.
function Seal({ motif }: { motif: string }) {
  return (
    <svg className="rv-stamp" viewBox="0 0 64 64" aria-hidden="true">
      <rect className="rv-stamp-face" x="2" y="2" width="60" height="60" rx="13" />
      <rect x="6" y="6" width="52" height="52" rx="9" stroke="currentColor" strokeWidth="1.2" fill="none" />
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="2">
        {motif === '梅' && (
          <>
            <path d="M8 48Q21 45 29 36T48 21M23 41Q23 27 17 20M28 37Q36 34 45 39M32 32L32 21" />
            <path d="M8 50L19 45L14 46M17 20L14 17" />
            {[
              [18, 25],
              [32, 19],
              [44, 39],
            ].map(([x, y]) => (
              <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
                <path
                  d="M-3 -4C-3 -10 4 -9 3 -4C9 -6 10 1 5 2C8 7 2 10 0 5C-4 10 -9 6 -5 2C-11 0 -8 -7 -3 -4Z"
                  className="rv-petal"
                />
                <circle r="2.1" fill="currentColor" stroke="none" />
              </g>
            ))}
          </>
        )}
        {motif === '兰' && (
          <>
            <path d="M20 52Q29 34 38 24M15 52L20 52L26 51M24 43Q32 20 23 14" />
            <path
              fill="currentColor"
              stroke="none"
              d="M21 52Q20 20 11 21Q16 20 19 24Q24 31 21 52M22 51Q41 18 54 30Q38 26 22 51M26 50Q49 29 53 46Q48 37 26 50M17 50Q13 37 8 34Q15 37 17 50M38 22Q32 10 40 10Q44 11 38 22M38 22Q22 19 29 15Q32 14 38 22M39 22Q52 10 52 18Q52 21 39 22M39 24Q48 24 47 28Q46 31 39 24"
            />
          </>
        )}
        {motif === '竹' && (
          <>
            <path d="M15 53L20 37M21 33L25 19M26 15L28 9M17 35L23 36M23 16L28 18M21 35Q31 24 43 25M25 17L15 13M35 26L40 18" />
            <path d="M18 53L22 38M23 33L27 20" />
            <path
              fill="currentColor"
              stroke="none"
              d="M31 28Q22 42 33 50Q29 39 31 28M33 27Q34 44 49 45Q37 35 33 27M37 26Q49 25 55 37Q48 35 37 26M37 25Q44 15 54 21Q45 20 37 25M37 21Q43 10 37 10Q34 15 37 21M21 16Q9 15 11 30Q15 19 21 16"
            />
          </>
        )}
        {motif === '菊' && (
          <>
            <path d="M28 34Q29 41 24 53M27 45Q43 42 49 37M27 49Q22 39 12 40" />
            <path
              fill="currentColor"
              stroke="none"
              d="M34 43Q44 32 52 35Q49 42 34 43M28 47Q45 42 47 51Q39 52 28 47M25 48Q14 50 12 41Q20 38 25 48"
            />
            <g transform="translate(31,24)">
              {Array.from({ length: 12 }, (_, i) => (
                <path
                  key={i}
                  transform={'rotate(' + i * 30 + ')'}
                  strokeWidth="1.7"
                  d="M-1 -6Q-6 -18 0 -14Q4 -12 1 -6"
                />
              ))}
              <circle r="3.5" />
            </g>
          </>
        )}
      </g>
    </svg>
  );
}

export function Review({ book, start }: Props) {
  const day = today();
  const plan = useMemo(() => reviewPlan(book, day), [book, day]);
  const run = streak(book, day);
  const seals = [
    ['梅', '初次提笔', plan.practiced, 1, '字'],
    ['兰', '听写十字', plan.passed, 10, '字'],
    ['竹', '连练七天', plan.longest, 7, '天'],
    ['菊', '写满百字', plan.practiced, 100, '字'],
  ] as const;
  const earned = seals.filter(([, , n, target]) => n >= target).length;
  return (
    <div className={book.calm ? 'rv rv-still' : 'rv'}>
      <div className="paper rv-top">
        <section className="rv-week">
          <div className="rv-row">
            <h2>近七天字数</h2>
            <strong>连续练习 {run} 天</strong>
          </div>
          <Week week={plan.week} />
          <dl>
            <div>
              <dt>练习天数</dt>
              <dd>{plan.days}</dd>
            </div>
            <div>
              <dt>练过的字</dt>
              <dd>{plan.practiced}</dd>
            </div>
            <div>
              <dt>听写通过</dt>
              <dd>{plan.passed}</dd>
            </div>
            <div>
              <dt>收藏字数</dt>
              <dd>{book.favorites.length}</dd>
            </div>
          </dl>
        </section>
        <Queue start={start} plan={plan} />
      </div>
      <section className="paper rv-awards">
        <div className="rv-row">
          <h2>练习印章</h2>
          <strong>已集 {earned} / 4 枚</strong>
        </div>
        <ul>
          {seals.map(([motif, title, n, target, unit]) => {
            const earned = n >= target;
            return (
              <li key={motif} className={earned ? 'rv-earned' : ''}>
                <Seal motif={motif} />
                <div>
                  <b>{title}</b>
                  <span>
                    {earned ? (
                      <>
                        <Check size={16} />
                        已获{motif}印
                      </>
                    ) : (
                      <>
                        {n} / {target} {unit}
                      </>
                    )}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
