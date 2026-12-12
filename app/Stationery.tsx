import { useEffect, useRef, useState } from 'react';
import { Check, Download, RotateCcw } from 'lucide-react';
import { outline, partialPath, span, type Line } from './brush';
import { today, type Book, type Card } from './model';
import { Sheet } from './Sheet';

export const papers = [
  { id: 'spring', title: '春 · 桃花渡', ink: '#245f51', ground: '#f4f6f2' },
  { id: 'river', title: '夏 · 烟波远', ink: '#15655e', ground: '#f2f6f4' },
  { id: 'autumn', title: '秋 · 霜林晚', ink: '#8a462d', ground: '#f8f4ed' },
  { id: 'winter', title: '冬 · 湖心雪', ink: '#37516c', ground: '#f2f4f7' },
];
export const paperFor = (id?: string) => papers.find((p) => p.id === id) || papers[0];

export function Papers({ book, patch }: { book: Book; patch: (p: Partial<Book>) => void }) {
  return (
    <div className="paper-menu">
      <div className="paper-options">
        {papers.map((p) => (
          <button
            key={p.id}
            onClick={() => patch({ paper: p.id })}
            aria-pressed={p.id === paperFor(book.paper).id}
          >
            <img src={'./' + p.id + '.webp'} alt="" />
            <span>
              {p.title}
              {p.id === paperFor(book.paper).id && <Check size={17} />}
            </span>
          </button>
        ))}
      </div>
      <button
        className="pen-toggle"
        role="switch"
        aria-checked={!!book.calm}
        onClick={() => patch({ calm: !book.calm })}
      >
        减少动态效果
        <i />
      </button>
      <p className="muted">关闭自动开场、飘落、盖章和切换动画，仍可主动播放笔顺与笔迹。</p>
    </div>
  );
}

export function Scenery({ paper }: { paper: string }) {
  return (
    <div
      key={paper}
      className={'scenery ' + paper}
      aria-hidden="true"
      style={{ backgroundImage: 'url(./' + paper + '.webp)' }}
    >
      {Array.from({ length: 9 }, (_, n) => (
        <i
          key={n}
          style={{
            left: ((n * 27 + 6) % 94) + '%',
            animationDelay: -1.7 * n + 's',
            animationDuration: 8 + (n % 5) * 2 + 's',
          }}
        />
      ))}
    </div>
  );
}

function drawCard(ctx: CanvasRenderingContext2D, img: HTMLImageElement, card: Card, id: string) {
  const { title, ink } = paperFor(id);
  ctx.fillStyle = '#fffcf5';
  ctx.fillRect(0, 0, 1080, 1440);
  ctx.drawImage(img, 0, 720, 1080, 720);
  const wash = ctx.createLinearGradient(0, 720, 0, 970);
  wash.addColorStop(0, '#fffcf5');
  wash.addColorStop(1, '#fffcf500');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 720, 1080, 250);
  ctx.strokeStyle = ink + '55';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 1008, 1368);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.font = '500 30px "Songti SC",serif';
  ctx.textAlign = 'left';
  ctx.fillText('拾 字   /   ' + title, 88, 106);
  ctx.textAlign = 'right';
  ctx.font = '25px Georgia,serif';
  ctx.fillText(today().replaceAll('-', '  .  '), 990, 106);
  ctx.textAlign = 'center';
  ctx.font = '42px "Kaiti SC",serif';
  ctx.fillText(card.char + '   ·   ' + card.pinyin, 540, 845);
  ctx.fillStyle = '#b84434';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(870, 689, 69, 118, 8);
  else ctx.rect(870, 689, 69, 118);
  ctx.fill();
  ctx.fillStyle = '#fff9eb';
  ctx.font = 'bold 42px "Songti SC",serif';
  ctx.fillText('拾', 904, 727);
  ctx.fillText('字', 904, 776);
}

export function Postcard({
  card,
  lines,
  initial,
  close,
  calm,
}: {
  card: Card;
  lines: Line[];
  initial: string;
  close: () => void;
  calm: boolean;
}) {
  const [id, set] = useState(initial);
  const [version, replay] = useState(0);
  const [ready, finished] = useState(false);
  const [error, fail] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancel = false,
      frame = 0;
    const img = new Image();
    const ctx = canvas.current!.getContext('2d')!;
    const poster = document.createElement('canvas');
    poster.width = 1080;
    poster.height = 1440;
    finished(false);
    fail(false);
    img.onload = () => {
      if (cancel) return;
      drawCard(poster.getContext('2d')!, img, card, id);
      const times = lines.map((l) => Math.min(850, Math.max(180, span(l.points) * 0.85)));
      const total = times.reduce((a, b) => a + b + 90, 0);
      const ms = calm && !version ? 0 : Math.min(5200, total);
      let origin = 0;
      function paint(t: number) {
        if (!origin) origin = t;
        const elapsed = ms ? Math.min((t - origin) / ms, 1) * total : total;
        ctx.drawImage(poster, 0, 0);
        ctx.save();
        ctx.translate(540 - 512 * 0.545, 480 + 388 * 0.545);
        ctx.scale(0.545, -0.545);
        ctx.fillStyle = '#1c2927';
        let start = 0;
        for (let n = 0; n < lines.length && start <= elapsed; n++) {
          const line = lines[n],
            f = Math.min((elapsed - start) / times[n], 1);
          const points = partialPath(line.points, f * f * (3 - 2 * f));
          ctx.fill(new Path2D(outline({ ...line, points })));
          start += times[n] + 90;
        }
        ctx.restore();
        if (elapsed < total) frame = requestAnimationFrame(paint);
        else finished(true);
      }
      frame = requestAnimationFrame(paint);
    };
    img.onerror = () => {
      if (!cancel) fail(true);
    };
    img.src = './' + id + '.webp';
    return () => {
      cancel = true;
      cancelAnimationFrame(frame);
    };
  }, [id, version, lines, card, calm]);
  function save() {
    const a = document.createElement('a');
    a.href = canvas.current!.toDataURL('image/png');
    a.download = '拾字-' + card.char + '-' + today() + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  return (
    <Sheet title="我的手写笺" close={close}>
      <div className="postcard">
        {error ? <p role="alert">未能加载画笺，请重试。</p> : null}
        <canvas ref={canvas} width={1080} height={1440} aria-label="本次手写轨迹回放" />
        <div className="seasons">
          {papers.map((p) => (
            <button key={p.id} onClick={() => set(p.id)} aria-pressed={p.id === id}>
              {p.title[0]}
            </button>
          ))}
        </div>
        <div className="rating">
          <button className="soft" onClick={() => replay((v) => v + 1)}>
            <RotateCcw size={18} />
            回放
          </button>
          <button disabled={!ready} className="primary" onClick={save}>
            <Download size={18} />
            保存图片
          </button>
        </div>
      </div>
    </Sheet>
  );
}
