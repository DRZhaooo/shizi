import { useEffect, useState } from 'react';
import { CloudDownload, CheckCircle2 } from 'lucide-react';

let ready: Promise<boolean> | undefined;
export function registerOffline() {
  if (import.meta.env.DEV || ready || !('serviceWorker' in navigator) || !('caches' in window)) return;
  ready = navigator.serviceWorker
    .register('./sw.js', { scope: './', updateViaCache: 'none' })
    .then(() => navigator.serviceWorker.ready)
    .then(() => true)
    .catch(() => false);
  if (window.matchMedia('(display-mode: standalone)').matches) {
    navigator.storage?.persist?.().catch(() => false);
  }
}
const packCount = 64;
const pack = (n: number) => new URL('./writing-data/' + n + '.json', document.baseURI).href;
const library = () => caches.open('shizi-packs-v1');
let loading: Promise<void> | undefined;
let count = 0;
const listeners = new Set<() => void>();
const signal = () => listeners.forEach((fn) => fn());
async function cacheAll() {
  const cache = await library();
  const needed = new Set(Array.from({ length: packCount }, (_, i) => pack(i)));
  for (const req of await cache.keys()) needed.delete(req.url);
  count = packCount - needed.size;
  const todo = Array.from(needed);
  signal();
  let failed = false;
  async function worker() {
    while (todo.length && !failed) {
      const url = todo.pop()!;
      try {
        // A successful request is persisted even on the first load before the worker claims the page.
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok || !res.headers.get('Content-Type')?.includes('json')) throw Error('download');
        const part = await res.clone().json();
        if (typeof part._notice !== 'string') throw Error('data');
        await cache.put(url, res);
        count++;
        signal();
      } catch {
        failed = true;
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (failed) throw Error('interrupted');
}
let interrupted = false;
export function Offline() {
  const [available, enable] = useState<boolean>();
  const [, tick] = useState(0);
  useEffect(() => {
    const refresh = () => tick((n) => n + 1);
    listeners.add(refresh);
    let mounted = true;
    async function check() {
      if (!(await ready)) throw Error();
      if (!loading) {
        const cache = await library();
        const present = new Set((await cache.keys()).map((req) => req.url));
        count = Array.from({ length: packCount }, (_, i) => pack(i)).filter((u) => present.has(u)).length;
      }
      if (mounted) enable(true);
    }
    void check().catch(() => {
      if (mounted) enable(false);
    });
    return () => {
      mounted = false;
      listeners.delete(refresh);
    };
  }, []);
  function download() {
    if (loading) return;
    interrupted = false;
    navigator.storage?.persist?.().catch(() => false);
    loading = cacheAll()
      .catch(() => {
        interrupted = true;
      })
      .finally(() => {
        loading = undefined;
        signal();
      });
    signal();
  }
  return (
    <section className="transfer" aria-label="离线字库">
      <h3>离线字库</h3>
      <p className="muted">
        下载全部笔顺约占 21 MB。下载完成后，可从同一入口离线练字。听写需要设备提供中文语音。
      </p>
      {available === false ? (
        <p className="transfer-warning">离线存储不可用，仍可在线练字。</p>
      ) : count === packCount && available ? (
        <p className="link" role="status">
          <CheckCircle2 size={18} /> 字库已下载，可以离线练字
        </p>
      ) : (
        <div className="transfer-buttons">
          <button className="soft" disabled={!available || !!loading} onClick={download}>
            <CloudDownload size={18} />
            {!available
              ? '准备中…'
              : loading
                ? '正在下载 ' + count + ' / 64'
                : interrupted
                  ? '继续下载'
                  : '下载离线字库'}
          </button>
        </div>
      )}
      {interrupted && count < packCount && (
        <p className="transfer-warning">下载中断，请检查网络和剩余空间后继续。</p>
      )}
    </section>
  );
}
