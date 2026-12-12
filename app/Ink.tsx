import { useEffect, useId, useRef, useState, type PointerEvent as PointEvent } from 'react';
import type { Glyph, Preferences } from './model';

import { outline, span, type Line } from './brush';
export type { Line } from './brush';
const side = 1192,
  left = -84,
  top = 984;
const view = left + ' ' + -top + ' ' + side + ' ' + side;
const widths = [14, 25, 38];

export function Example({ glyph, char }: { glyph?: Glyph; char: string }) {
  return glyph ? (
    <svg className="example" viewBox="-16 -916 1056 1056" role="img" aria-label={char}>
      <g transform="scale(1 -1)" fill="currentColor">
        {glyph.strokes.map((d, i) => (
          <path d={d} key={i} />
        ))}
      </g>
    </svg>
  ) : (
    <span className="example">{char}</span>
  );
}

export function Animated({ glyph, i, ms }: { glyph: Glyph; i: number; ms: number }) {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const points = glyph.medians[i];
  const cursor = useRef<SVGAnimateMotionElement>(null);
  useEffect(() => {
    cursor.current?.beginElement?.();
  }, [i, ms]);
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={glyph.strokes[i]} />
        </clipPath>
      </defs>
      <polyline
        key={i}
        points={points.map((p) => p.join(',')).join(' ')}
        clipPath={'url(#' + id + ')'}
        stroke="#c34d37"
        strokeWidth="172"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        pathLength="1"
        strokeDasharray="1 1"
        className="moving"
        style={{ animationDuration: ms + 'ms' }}
      />
      <circle r="16" fill="#bd4831" stroke="#fff8df" strokeWidth="5" className="tip-dot">
        <animateMotion
          ref={cursor}
          begin="indefinite"
          dur={ms + 'ms'}
          path={'M' + points.map((p) => p.join(' ')).join('L')}
          fill="freeze"
        />
      </circle>
    </g>
  );
}

function duration(stroke: number[][], speed: number) {
  const length = span(stroke);
  return Math.round(Math.max(460, Math.min(1250, length * 1.3)) / speed);
}

export function Demo({
  glyph,
  start,
  single,
  speed,
  onFinish,
  onStep,
}: {
  glyph: Glyph;
  start: number;
  single: boolean;
  speed: number;
  onFinish: () => void;
  onStep?: (n: number) => void;
}) {
  const [i, set] = useState(start);
  const ms = duration(glyph.medians[i], speed);
  useEffect(() => {
    onStep?.(i);
  }, [i, onStep]);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  });
  useEffect(() => {
    const last = single || i === glyph.strokes.length - 1;
    const id = window.setTimeout(() => (last ? finish.current() : set(i + 1)), ms + (last ? 550 : 230));
    return () => clearTimeout(id);
  }, [i, ms, single, glyph]);
  return (
    <g>
      {glyph.strokes.map((d, n) => (
        <path d={d} key={n} fill={n < i ? '#1f3834' : '#dcdad3'} />
      ))}
      <Animated key={i} glyph={glyph} i={i} ms={ms} />
    </g>
  );
}

function brush(line: Line, key: number) {
  return <path d={outline(line)} key={key} fill="#1e302f" />;
}

type Props = {
  glyph?: Glyph;
  trace: boolean;
  settings: Preferences;
  lines: Line[];
  compare: boolean;
  demo: 'all' | 'one' | null;
  onDemoEnd: () => void;
  disabled: boolean;
  onStroke: (line: Line) => void;
  onFinger: () => void;
};

export function Ink({
  glyph,
  trace,
  settings,
  lines,
  compare,
  demo,
  onDemoEnd,
  disabled,
  onStroke,
  onFinger,
}: Props) {
  const pen = useRef<{ id: number; isPen: boolean; line: Line } | null>(null);
  const draft = useRef<SVGPathElement>(null);
  const next = lines.length;
  const origin = glyph?.medians[next]?.[0];
  const clearPen = () => {
    pen.current = null;
    draft.current?.removeAttribute('d');
  };
  useEffect(() => {
    if (disabled || demo) clearPen();
  }, [disabled, demo]);
  const sample = (event: PointEvent<SVGSVGElement>) => {
    const drawing = pen.current;
    if (!drawing || drawing.id !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const events = event.nativeEvent.getCoalescedEvents?.();
    const pts = drawing.line.points;
    for (const p of events?.length ? events : [event]) {
      const x = Math.round(((p.clientX - rect.left) / rect.width) * side + left);
      const y = Math.round(top - ((p.clientY - rect.top) / rect.height) * side);
      const last = pts.at(-1);
      if (!last || Math.hypot(last[0] - x, last[1] - y) > 2)
        pts.push([x, y, drawing.isPen && p.pressure > 0 ? p.pressure : (last?.[2] ?? 0.5)]);
    }
    draft.current?.setAttribute('d', outline(drawing.line));
  };
  const start = (event: PointEvent<SVGSVGElement>) => {
    event.preventDefault();
    if (disabled || demo || event.button !== 0 || (trace && !origin)) return;
    const isPen = event.pointerType === 'pen';
    if (event.pointerType === 'touch' && settings.penOnly) {
      if (!pen.current) onFinger();
      return;
    }
    if (pen.current && (!isPen || pen.current.isPen)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pen.current = { id: event.pointerId, isPen, line: { points: [], width: widths[settings.width - 1] } };
    sample(event);
  };
  const finish = (event: PointEvent<SVGSVGElement>) => {
    if (pen.current?.id !== event.pointerId) return;
    sample(event);
    const { line } = pen.current;
    clearPen();
    if (!disabled && !demo) onStroke(line);
  };
  const cancel = (event: PointEvent<SVGSVGElement>) => {
    if (pen.current?.id === event.pointerId) clearPen();
  };
  return (
    <div className="ink-board" onContextMenu={(e) => e.preventDefault()}>
      <svg aria-hidden="true" className="ruling" viewBox="0 0 400 400">
        {settings.grid !== '方格' && <path d="M200 0V400M0 200H400" strokeDasharray="7 5" />}
        {settings.grid === '米字格' && <path d="M0 0L400 400M0 400L400 0" strokeDasharray="6 6" />}
      </svg>
      <svg
        aria-label="汉字书写区"
        role="application"
        className="ink"
        viewBox={view}
        onPointerDown={start}
        onPointerMove={sample}
        onPointerUp={finish}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onDragStart={(e) => e.preventDefault()}
      >
        <g transform="scale(1 -1)" pointerEvents="none">
          {demo && glyph ? (
            <Demo
              glyph={glyph}
              single={demo === 'one'}
              start={demo === 'one' ? next : 0}
              speed={settings.speed}
              onFinish={onDemoEnd}
            />
          ) : (
            <>
              {glyph &&
                trace &&
                glyph.strokes.map((d, i) => i > next && <path key={i} d={d} fill="#d8d6ce" />)}
              {glyph &&
                trace &&
                glyph.strokes
                  .slice(0, next)
                  .map((d, i) => <path key={i} d={d} className="right-stroke" fill="#233935" />)}
              {glyph && trace && origin && <path d={glyph.strokes[next]} fill="#c74d39" />}
              {glyph && trace && origin && (
                <circle
                  className="origin-ring"
                  key={next}
                  cx={origin[0]}
                  cy={origin[1]}
                  r="19"
                  fill="none"
                  stroke="#bc4834"
                  strokeWidth="4"
                />
              )}
              {glyph && trace && origin && (
                <circle cx={origin[0]} cy={origin[1]} r={11} fill="white" stroke="#bd442e" strokeWidth="4" />
              )}
              {compare && glyph?.strokes.map((d, i) => <path key={i} d={d} fill="#d79977" opacity=".45" />)}
              {!trace && lines.map(brush)}
            </>
          )}
          <path ref={draft} fill="#1e302f" />
        </g>
      </svg>
    </div>
  );
}
