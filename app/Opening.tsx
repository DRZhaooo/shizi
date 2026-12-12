import { useEffect, useRef, useState } from 'react';
import { ChevronsRight } from 'lucide-react';
import { getGlyph, today, type Glyph } from './model';
import { scrollImage } from './landscape';

const seen = 'shizi.opening.1';
export function shouldOpen(calm?: boolean) {
  if (calm || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return localStorage.getItem(seen) !== today();
  } catch {
    return false;
  }
}

// Precompute when the edge of each pool of ink reaches a point on the paper.
// Only the small alpha mask changes per frame. The painted image stays sharp.
function inkWash(target: HTMLCanvasElement, img: HTMLImageElement) {
  const ctx = target.getContext('2d')!;
  const mask = document.createElement('canvas');
  const w = (mask.width = 440),
    h = (mask.height = 176);
  const m = mask.getContext('2d')!;
  const pixels = m.createImageData(w, h);
  const times = new Float32Array(w * h);
  const drops = [
    [46, 122, 0],
    [358, 70, 14],
    [151, 105, 29],
    [420, 148, 26],
    [223, 148, 51],
    [276, 94, 48],
  ];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let reach = Infinity;
      for (const [cx, cy, delay] of drops) {
        reach = Math.min(reach, Math.hypot(x - cx, (y - cy) * 1.12) + delay);
      }
      const grain = Math.sin(12.7 * x + 19.5 * y) * 2 + Math.sin(0.67 * x + 1.58 * y) * 1.9;
      const tide =
        Math.sin(0.085 * x + Math.sin(y * 0.16)) * 5 + Math.sin(0.125 * y + Math.sin(0.07 * x) * 2) * 7;
      times[y * w + x] = reach + grain + tide;
    }
  return (progress: number) => {
    ctx.clearRect(0, 0, target.width, target.height);
    if (progress < 1) {
      const edge = 240 * progress;
      for (let i = 0; i < times.length; i++) {
        pixels.data[i * 4 + 3] = (edge - times[i]) * 10;
      }
      m.putImageData(pixels, 0, 0);
      ctx.drawImage(mask, 0, 0, target.width, target.height);
      ctx.globalCompositeOperation = 'source-in';
    }
    ctx.drawImage(img, 0, 0, target.width, target.height);
    ctx.globalCompositeOperation = 'source-over';
  };
}

function TitleGlyph({ char }: { char: string }) {
  const [glyph, set] = useState<Glyph>();
  useEffect(() => {
    let mounted = true;
    getGlyph(char)
      .then((g) => {
        if (mounted) set(g);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [char]);
  return (
    <span className="entry-char">
      {glyph ? (
        <svg viewBox="-16 -916 1056 1056" aria-hidden="true">
          <g transform="scale(1 -1)" fill="currentColor">
            {glyph.strokes.map((d, n) => (
              <path key={n} d={d} style={{ animationDelay: (char === '拾' ? 0 : 440) + n * 66 + 'ms' }} />
            ))}
          </g>
        </svg>
      ) : (
        char
      )}
    </span>
  );
}

export function Flight() {
  return (
    <svg className="wild-geese" viewBox="0 0 170 62" aria-hidden="true">
      {[
        [12, 20, 1],
        [50, 9, 0.8],
        [93, 26, 1.25],
        [140, 39, 0.84],
        [71, 46, 0.63],
      ].map(([x, y, k], i) => (
        <g transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'} key={i}>
          <path
            d="M0 1Q-4 -6 -14 -5Q-8 -4 -1 4H1Q5 -3 14 -8Q5 -7 0 1"
            style={{ animationDelay: -0.23 * i + 's' }}
          />
        </g>
      ))}
    </svg>
  );
}

export function Opening({ close, calm }: { close: () => void; calm?: boolean }) {
  const root = useRef<HTMLDialogElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const done = useRef(close);
  done.current = close;
  useEffect(() => {
    const dlg = root.current!;
    dlg.showModal();
    try {
      localStorage.setItem(seen, today());
    } catch {
      /* Timers and skip still work without storage. */
    }
    const still = calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
    let live = true,
      raf = 0,
      exit = 0;
    const fade = () => {
      if (!live) return;
      dlg.classList.add('fading');
      exit = window.setTimeout(() => done.current(), still ? 0 : 420);
    };
    let end = window.setTimeout(fade, 4100);
    const begin = performance.now();
    scrollImage()
      .then((img) => {
        if (!live || dlg.classList.contains('fading')) return;
        const draw = inkWash(surface.current!, img);
        const start = performance.now();
        if (still) {
          draw(1);
          return;
        }
        const duration = Math.min(3300, Math.max(1350, 3320 - (start - begin)));
        window.clearTimeout(end);
        end = window.setTimeout(fade, duration);
        const tick = (now: number) => {
          if (!live) return;
          const f = Math.min(1, Math.max(0, (now - start) / (duration * 0.78)));
          draw(f * (1.18 - 0.18 * f));
          if (f < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      })
      .catch(() => {
        /* The calligraphic title works without the panorama. */
      });
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      clearTimeout(end);
      clearTimeout(exit);
      dlg.close();
    };
  }, [calm]);
  return (
    <dialog className="opening" ref={root} aria-label="拾字开场" onCancel={close}>
      <canvas ref={surface} width={1800} height={720} aria-hidden="true" />
      <Flight />
      <section className="entry-title">
        <h1 aria-label="拾字">
          <TitleGlyph char="拾" />
          <TitleGlyph char="字" />
          <i aria-hidden="true">百字</i>
        </h1>
        <p>一字一景，百字成卷</p>
      </section>
      <button className="skip-entry" onClick={close}>
        跳过 <ChevronsRight size={17} />
      </button>
    </dialog>
  );
}
