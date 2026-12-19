import { useEffect, useState } from 'react';
import { CloudDownload, CheckCircle2 } from 'lucide-react';
import { paintings, masterpieces, dedications } from './data/artworks';

// An earlier install can still control this tab while the new files are
// downloading. navigator.serviceWorker.ready alone would resolve for the old
// worker, which does not know how to serve the gallery's direct address.
async function activeVersion(registration: ServiceWorkerRegistration) {
  const cached = async () =>
    !!(await caches.match(new URL('./gallery.html', document.baseURI))) &&
    !!(await caches.match(import.meta.url));
  if (!registration.installing && !registration.waiting && registration.active?.state === 'activated') {
    if (await cached()) return true;
    await registration.update();
  }
  const worker = registration.installing || registration.waiting || registration.active;
  if (!worker) return false;
  if (worker.state !== 'activated' && worker.state !== 'redundant') {
    await new Promise<void>((resolve) => {
      const check = () => {
        if (worker.state !== 'activated' && worker.state !== 'redundant') return;
        worker.removeEventListener('statechange', check);
        resolve();
      };
      worker.addEventListener('statechange', check);
      check();
    });
  }
  return worker.state === 'activated' && cached();
}

let ready: Promise<boolean> | undefined;
export function registerOffline() {
  if (import.meta.env.DEV || ready || !('serviceWorker' in navigator) || !('caches' in window)) return;
  ready = navigator.serviceWorker
    .register('./sw.js', { scope: './', updateViaCache: 'none' })
    .then(activeVersion)
    .catch(() => false);
  if (window.matchMedia('(display-mode: standalone)').matches) {
    navigator.storage?.persist?.().catch(() => false);
  }
}
// Keep the jobs outside the settings sheet so closing it doesn't stop a download.
function library(name: string, paths: string[]) {
  const urls = paths.map((path) => new URL(path, document.baseURI).href);
  const listeners = new Set<() => void>();
  return {
    name,
    urls,
    listeners,
    notify: () => listeners.forEach((fn) => fn()),
    count: 0,
    loading: false,
    interrupted: false,
  };
}
type Library = ReturnType<typeof library>;
const writing = library(
  'shizi-packs-v1',
  Array.from({ length: 64 }, (_, i) => './writing-data/' + i + '.json'),
);
const works = [...paintings, ...masterpieces, ...dedications];
const gallery = library(
  'shizi-art-v1',
  works.flatMap(({ id }) => ['./art/thumb/' + id + '.webp', './art/' + id + '.webp']),
);

async function inspect(job: Library) {
  const cache = await caches.open(job.name);
  const present = new Set((await cache.keys()).map((req) => req.url));
  const todo = job.urls.filter((url) => !present.has(url));
  return { cache, todo };
}

async function cacheAll(job: Library) {
  const { cache, todo } = await inspect(job);
  job.count = job.urls.length - todo.length;
  job.notify();
  let failed = false;
  async function worker() {
    while (todo.length && !failed) {
      const url = todo.shift()!;
      try {
        // Bypass the worker here so a file only counts after a successful cache write.
        const res = await fetch(url, { cache: 'no-store' });
        const type = job === writing ? 'json' : 'image/webp';
        if (!res.ok || !res.headers.get('Content-Type')?.includes(type)) throw Error('download');
        if (job === writing) {
          const part = await res.clone().json();
          if (typeof part._notice !== 'string') throw Error('data');
        }
        await cache.put(url, res);
        job.count++;
        job.notify();
      } catch {
        failed = true;
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (failed) throw Error('interrupted');
}

function Download({ job }: { job: Library }) {
  const [available, enable] = useState<boolean>();
  const [, tick] = useState(0);
  useEffect(() => {
    const refresh = () => tick((n) => n + 1);
    job.listeners.add(refresh);
    let mounted = true;
    async function check() {
      if (!(await ready)) throw Error();
      if (!job.loading) {
        const { todo } = await inspect(job);
        if (mounted && !job.loading) job.count = job.urls.length - todo.length;
      }
      if (mounted) enable(true);
    }
    void check().catch(() => {
      if (mounted) enable(false);
    });
    return () => {
      mounted = false;
      job.listeners.delete(refresh);
    };
  }, [job]);
  function download() {
    if (job.loading) return;
    job.loading = true;
    job.interrupted = false;
    navigator.storage?.persist?.().catch(() => false);
    void cacheAll(job)
      .catch(() => {
        job.interrupted = true;
      })
      .finally(() => {
        job.loading = false;
        job.notify();
      });
    job.notify();
  }
  const { count, loading, interrupted, urls } = job;
  const total = urls.length;
  const label = job === writing ? '字库' : '画库';
  const activity = job === writing ? '练字' : '赏画';
  return (
    <section className="transfer" aria-label={'离线' + label}>
      <h3>离线{label}</h3>
      <p className="muted">
        {job === writing
          ? '下载全部笔顺约占 21 MB。下载完成后，可从同一入口离线练字。听写需要设备提供中文语音。'
          : '平时只缓存看过的图片。下载全部 ' +
            works.length +
            ' 幅画和缩略图约占 38 MB。导赏文字随应用保存，离线练字还需下载字库。'}
      </p>
      {available === false ? (
        <p className="transfer-warning">离线存储不可用，仍可在线{activity}。</p>
      ) : count === total && available ? (
        <p className="link" role="status">
          <CheckCircle2 size={18} /> {label}已下载，可以离线{activity}
        </p>
      ) : (
        <div className="transfer-buttons">
          <button className="soft" disabled={!available || loading} onClick={download}>
            <CloudDownload size={18} />
            {!available
              ? '准备中…'
              : loading
                ? '正在下载 ' + count + ' / ' + total
                : interrupted
                  ? '继续下载'
                  : '下载离线' + label}
          </button>
        </div>
      )}
      {interrupted && count < total && (
        <p className="transfer-warning">下载中断，请检查网络和剩余空间后继续。</p>
      )}
    </section>
  );
}

export function Offline() {
  return (
    <>
      <Download job={writing} />
      <Download job={gallery} />
    </>
  );
}
