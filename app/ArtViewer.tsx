import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  Download,
  ExternalLink,
  Expand,
  Shrink,
  Feather,
  Maximize,
  Minus,
  Pause,
  Play,
  Plus,
  X,
  ScanSearch,
  NotebookPen,
  ArrowRight,
} from 'lucide-react';
import type { Artwork } from './data/artworks';
import { Sheet } from './Sheet';
import { ArtLine, type LineActions } from './ArtLine';
import { looking } from './looking';
import './art-viewer.css';

import { clamp, framing, reframe, type Area, type Camera, type Point } from './art-frame';

type Props = {
  debut?: boolean;
  work: Artwork;
  close: () => void;
  onPractice: (text?: string) => void;
  onTitle: () => void;
  lineActions: LineActions;
  titleStarted: boolean;
  reflection: string;
  onReflect: (text: string) => void;
  canSave: boolean;
  canPractice: boolean;
};

const center = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const local = (el: Element, p: Pick<MouseEvent, 'clientX' | 'clientY'>) => {
  const bounds = el.getBoundingClientRect();
  return { x: p.clientX - bounds.left, y: p.clientY - bounds.top };
};

export function ArtViewer(props: Props) {
  return <Exhibition key={props.work.id} {...props} />;
}

function Exhibition({
  work,
  close,
  onPractice,
  debut,
  onTitle,
  titleStarted,
  lineActions,
  reflection,
  onReflect,
  canSave,
  canPractice,
}: Props) {
  const [writing, write] = useState(false);
  const [exercises, showExercises] = useState(false);
  const [mode, compose] = useState<'initial' | 'detail' | 'whole'>('initial');
  const study = mode === 'detail';
  const lesson = looking(work);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const [box, measure] = useState<Area>({ width: 1, height: 1 });
  const [frame, render] = useState<Camera>({ x: 0, y: 0, scale: 1 / work.width });
  const current = useRef(frame);
  const [playing, play] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [loading, load] = useState<'loading' | 'ready' | 'error'>('loading');
  const [trial, retry] = useState(0);
  const image = './art/' + work.id + '.webp';
  const { fit, max, start, panorama, contain } = framing(work, box);
  const width = frame.scale * work.width;
  const height = frame.scale * work.height;
  const ready = loading === 'ready';
  const cx = { x: box.width / 2, y: box.height / 2 };

  function move(camera: Camera) {
    current.current = camera;
    render(camera);
  }

  useLayoutEffect(() => {
    const root = dialog.current!;
    root.showModal();
    return () => root.close();
  }, []);
  useLayoutEffect(() => {
    const surface = stage.current!;
    let prior: Area | undefined;
    const resize = () => {
      const bounds = { width: surface.clientWidth, height: surface.clientHeight };
      if (
        !bounds.width ||
        !bounds.height ||
        (prior?.width === bounds.width && prior.height === bounds.height)
      )
        return;
      pointers.current.clear();
      measure(bounds);
      const previous = prior;
      prior = bounds;
      if (previous) {
        move(reframe(work, current.current, previous, bounds));
        return;
      }
      const view = framing(work, bounds);
      if (mode === 'initial') {
        move(
          view.contain({
            scale: view.start,
            x: -Infinity,
            y: (bounds.height - work.height * view.start) / 2,
          }),
        );
        return;
      }
      // Coordinates cover the entire image, including colophons. Use the height of
      // the silk for a handscroll, so a distant bridge remains easy to see.
      const scale = mode === 'whole' ? view.fit : view.panorama ? view.start * 1.45 : view.fit * 2.32;
      move(
        view.contain({
          scale,
          x: bounds.width / 2 - lesson.x * work.width * scale,
          y: bounds.height / 2 - lesson.y * work.height * scale,
        }),
      );
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    return () => observer.disconnect();
  }, [work, mode]);

  // Keep the point between two fingers anchored to the same brush mark.
  function zoom(factor: number, anchor = cx, target = anchor) {
    play(false);
    const v = current.current;
    if (!v.scale) return;
    const scale = clamp(factor * v.scale, fit, max);
    move(
      contain({
        scale,
        x: target.x - ((anchor.x - v.x) * scale) / v.scale,
        y: target.y - ((anchor.y - v.y) * scale) / v.scale,
      }),
    );
  }
  function drag(dx: number, dy: number) {
    play(false);
    const v = current.current;
    move(contain({ ...v, x: v.x + dx, y: v.y + dy }));
  }
  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!ready || e.button !== 0 || pointers.current.size >= 2) return;
    play(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, local(e.currentTarget, e));
  }
  function pointerMove(e: PointerEvent<HTMLDivElement>) {
    const points = pointers.current;
    const before = points.get(e.pointerId);
    if (!before) return;
    const now = local(e.currentTarget, e);
    points.delete(e.pointerId);
    const fixed = points.values().next().value;
    if (fixed) {
      const ratio = distance(fixed, now) / Math.max(1, distance(fixed, before));
      zoom(ratio, center(fixed, before), center(fixed, now));
    } else {
      drag(now.x - before.x, now.y - before.y);
    }
    points.set(e.pointerId, now);
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
  }
  useEffect(() => {
    const surface = stage.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * 0.01), local(surface, e));
      else if (current.current.scale * work.height <= box.height + 1) drag(-(e.deltaX || e.deltaY), 0);
      else drag(-e.deltaX, -e.deltaY);
    };
    surface.addEventListener('wheel', wheel, { passive: false });
    return () => surface.removeEventListener('wheel', wheel);
  }, [box, work]);

  function toggleTour() {
    if (study) {
      compose('initial');
      play(true);
      return;
    }
    if (!playing && (frame.x >= -1 || width <= box.width + 1)) {
      move(contain({ scale: start, x: -Infinity, y: (box.height - work.height * start) / 2 }));
    }
    play(!playing);
  }
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;
    const tick = (time: number) => {
      const camera = current.current;
      const seconds = clamp(time - last, 0, 65) / 1000;
      const x = Math.min(0, camera.x + seconds * clamp(box.width / 10, 55, 135));
      move({ ...camera, x });
      last = time;
      if (x < 0) raf = requestAnimationFrame(tick);
      else play(false);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [box, playing]);

  function locate(e: PointerEvent<HTMLDivElement>) {
    if (!ready) return;
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const fraction = local(e.currentTarget, e).x / e.currentTarget.clientWidth;
    play(false);
    const scale = width <= box.width + 1 ? start : frame.scale;
    move(
      contain({
        scale,
        x: cx.x - fraction * scale * work.width,
        y: scale === frame.scale ? frame.y : (box.height - work.height * scale) / 2,
      }),
    );
  }
  function keys(e: KeyboardEvent<HTMLElement>) {
    if (!ready) return;
    switch (e.key) {
      case 'ArrowLeft':
        drag(box.width * 0.22, 0);
        break;
      case 'ArrowRight':
        drag(-box.width * 0.22, 0);
        break;
      case 'ArrowUp':
        drag(0, box.height * 0.22);
        break;
      case 'ArrowDown':
        drag(0, -box.height * 0.22);
        break;
      case 'Home':
        drag(Infinity, 0);
        break;
      case 'End':
        drag(-Infinity, 0);
        break;
      case '+':
      case '=':
        zoom(1.35);
        break;
      case '-':
        zoom(1 / 1.35);
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  return (
    <>
      <dialog
        className="art-viewer"
        data-quiet={quiet}
        ref={dialog}
        aria-label={'赏画 · ' + work.title}
        onCancel={(e) => {
          if (quiet) {
            e.preventDefault();
            setQuiet(false);
          } else close();
        }}
        onKeyDown={keys}
      >
        <section className="av-top">
          <span className={debut ? 'av-seal av-new-seal' : 'av-seal'} aria-hidden="true">
            {debut ? '入藏' : '拾字'}
          </span>
          <div>
            <h2>{work.title}</h2>
            <p>{[work.era, work.artist].filter(Boolean).join(' · ')}</p>
          </div>
          <button
            className="av-study"
            aria-pressed={study}
            onClick={() => {
              play(false);
              compose(study ? 'whole' : 'detail');
            }}
            disabled={!ready}
          >
            {study ? <Maximize /> : <ScanSearch />}
            {study ? '回看全画' : '细看 · ' + lesson.topic}
          </button>
          <button
            className="av-quiet"
            aria-label={quiet ? '显示赏画工具' : '只看画'}
            title={quiet ? '显示赏画工具' : '只看画'}
            aria-pressed={quiet}
            disabled={!ready}
            onClick={() => setQuiet((v) => !v)}
          >
            {quiet ? <Shrink /> : <Expand />}
            <span>{quiet ? '返回' : '只看画'}</span>
          </button>
          <button className="av-close" aria-label="关闭赏画" onClick={close}>
            <X />
          </button>
        </section>
        <section className={debut && ready ? 'av-frame av-unfold' : 'av-frame'}>
          <div
            ref={stage}
            className="av-canvas"
            data-pan={width > box.width + 1 || height > box.height + 1}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            onDoubleClick={(e) =>
              zoom(frame.scale > start + 0.001 ? start / frame.scale : 1.8, local(e.currentTarget, e))
            }
          >
            <img
              key={trial}
              src={image}
              alt={work.title}
              draggable={false}
              onLoad={() => load('ready')}
              onError={() => load('error')}
              style={{
                width,
                height,
                transform: 'translate3d(' + frame.x + 'px,' + frame.y + 'px,0)',
                opacity: ready ? 1 : 0,
              }}
            />
            {!ready && (
              <span role="status" className="av-loading">
                {loading === 'loading' ? (
                  '正在展开画卷…'
                ) : (
                  <>
                    画作未能载入，请检查网络。
                    <button
                      onClick={() => {
                        load('loading');
                        retry((t) => t + 1);
                      }}
                    >
                      重新载入
                    </button>
                  </>
                )}
              </span>
            )}
          </div>
        </section>
        <section className="av-controls">
          {panorama && (
            <>
              <button className="av-tour" onClick={toggleTour} disabled={!ready}>
                {playing ? (
                  <>
                    <Pause />
                    暂停展卷
                  </>
                ) : (
                  <>
                    <Play />
                    {study
                      ? '从头展卷'
                      : frame.x < -1 && frame.x > box.width - width + 1
                        ? '继续展卷'
                        : '自动展卷'}
                  </>
                )}
              </button>
              <div
                role="slider"
                tabIndex={0}
                className="av-track"
                aria-label="长卷位置"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={width > box.width ? Math.round((100 * -frame.x) / (width - box.width)) : 0}
                onPointerDown={locate}
                onPointerMove={locate}
              >
                <span style={{ backgroundImage: 'url(./art/thumb/' + work.id + '.webp)' }}>
                  <i
                    style={{
                      left: Math.max(0, -frame.x / width) * 100 + '%',
                      width: Math.min(1, box.width / width) * 100 + '%',
                    }}
                  />
                </span>
              </div>
            </>
          )}
          <div className="av-zoom">
            <button
              disabled={!ready || frame.scale <= fit + 0.0001}
              aria-label="缩小"
              onClick={() => zoom(1 / 1.35)}
            >
              <Minus />
            </button>
            <span title="相对初始画面的缩放比例">{Math.round((frame.scale / start) * 100)}%</span>
            <button
              disabled={!ready || frame.scale >= max - 0.0001}
              aria-label="放大"
              onClick={() => zoom(1.35)}
            >
              <Plus />
            </button>
            <button
              disabled={!ready}
              onClick={() => {
                if (study) compose('whole');
                zoom(fit / frame.scale);
              }}
            >
              <Maximize />
              适屏
            </button>
          </div>
        </section>
        <section className="av-end">
          <p className="av-reading" aria-live="polite">
            {study ? (
              <>
                <strong>{lesson.topic}</strong>
                {lesson.reading}
              </>
            ) : (
              work.note
            )}
          </p>
          <div className="av-actions">
            <a
              href={work.source}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="来源"
              title={work.museum}
            >
              <ExternalLink />
              <span>来源</span>
            </a>
            {ready && (
              <a href={image} download={work.title + '.webp'} aria-label="保存画作" title="保存画作">
                <Download />
                <span>保存画作</span>
              </a>
            )}
            <button
              className="av-note"
              onClick={() => {
                play(false);
                write(true);
              }}
            >
              <NotebookPen />
              {reflection.trim() ? '看随笔' : '写一句'}
            </button>
            <button
              onClick={() => {
                play(false);
                showExercises(true);
              }}
            >
              <Feather />
              练画中字
            </button>
          </div>
        </section>
      </dialog>
      {exercises && (
        <Sheet title="画中练字" close={() => showExercises(false)} wide>
          <div className="art-exercises">
            <h2>{work.title.replace('（画心）', '')}</h2>
            <ArtLine work={work} {...lineActions} />
            <button className="line-alternative" onClick={() => onPractice()}>
              <span>
                <strong>画名与赏画提示</strong>
                <small>{work.note}</small>
              </span>
              <ArrowRight size={18} />
            </button>
            <button
              className="line-alternative"
              aria-label={titleStarted ? '继续补画名' : '补写画名'}
              onClick={() => {
                showExercises(false);
                onTitle();
              }}
            >
              <span>
                <strong>{titleStarted ? '继续补画名' : '补写画名'}</strong>
                <small>读线索，试着把画名补完整。</small>
              </span>
              <ArrowRight size={18} />
            </button>
          </div>
        </Sheet>
      )}
      {writing && (
        <Sheet title="观画随笔" close={() => write(false)}>
          <div className="reflection">
            <h2>{work.title}</h2>
            <p className="reflection-author">
              {work.era} · {work.artist}
            </p>
            <label htmlFor="art-thought">{lesson.prompt}</label>
            <textarea
              id="art-thought"
              rows={4}
              maxLength={100}
              value={reflection}
              onChange={(e) => onReflect(e.target.value.slice(0, 100))}
              placeholder="留一句给下次看画的自己。"
            />
            <p className="reflection-saved">
              <span>{canSave ? '随笔自动保存在本机' : '浏览器存储不可用，请另存随笔'}</span>
              <span>{reflection.length} / 100</span>
            </p>
            <div className="reflection-tools">
              <button
                className="link"
                onClick={() => {
                  write(false);
                  onTitle();
                }}
              >
                <Feather size={18} />
                {titleStarted ? '继续补画名' : '补写画名'}
              </button>
              {canPractice ? (
                <button className="primary" onClick={() => onPractice(reflection)}>
                  练这句话
                  <ArrowRight size={17} />
                </button>
              ) : (
                <button className="soft" onClick={() => write(false)}>
                  返回赏画
                </button>
              )}
            </div>
            {canPractice && <p className="reflection-help">选取前十个不重复的可练汉字，原句保留在随笔里。</p>}
          </div>
        </Sheet>
      )}
    </>
  );
}
