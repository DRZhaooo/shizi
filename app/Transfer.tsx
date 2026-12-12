import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { type Book, type Dictionary, key, today, completed } from './model';
import './transfer.css';
import { validSignatures, validReflections } from './seals';

type Backup = { format: string; savedAt: string; book: Book };
type Fields = Record<string, unknown>;
const isObject = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v);
const only = (value: Fields, fields: string[]) => Object.keys(value).every((k) => fields.includes(k));
const validDate = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;

// The file comes from another browser. Never write any part of it before validating it all.
function isBackup(v: unknown, dict: Dictionary): v is Backup {
  if (
    !isObject(v) ||
    v.format !== key ||
    !only(v, ['format', 'savedAt', 'book']) ||
    typeof v.savedAt !== 'string' ||
    !Number.isFinite(Date.parse(v.savedAt)) ||
    new Date(v.savedAt).toISOString() !== v.savedAt ||
    !isObject(v.book)
  )
    return false;
  const b = v.book;
  const s = b.settings;
  const chars = (text: unknown): text is string =>
    typeof text === 'string' &&
    new Set(text).size === text.length &&
    [...text].every((c) => Object.hasOwn(dict, c));
  const group = (g: unknown): g is Book['group'] =>
    isObject(g) &&
    only(g, ['chars', 'title', 'note']) &&
    chars(g.chars) &&
    g.chars.length >= 1 &&
    g.chars.length <= 10 &&
    typeof g.title === 'string' &&
    !!g.title.trim() &&
    g.title.length <= 40 &&
    (g.note === undefined || (typeof g.note === 'string' && g.note.length <= 100));

  if (
    !only(b, [
      'group',
      'index',
      'mode',
      'favorites',
      'review',
      'journal',
      'settings',
      'drafts',
      'custom',
      'learned',
      'signatures',
      'reflections',
      'paper',
      'calm',
    ]) ||
    (b.learned !== undefined &&
      (!Array.isArray(b.learned) ||
        b.learned.length > 500 ||
        !b.learned.every((l) => typeof l === 'string' && l.length < 100))) ||
    (b.calm !== undefined && typeof b.calm !== 'boolean') ||
    (b.paper !== undefined && !['spring', 'river', 'autumn', 'winter'].some((p) => p === b.paper)) ||
    !group(b.group) ||
    typeof b.index !== 'number' ||
    !Number.isInteger(b.index) ||
    b.index < 0 ||
    b.index >= b.group.chars.length ||
    !['trace', 'copy', 'dictate'].some((m) => m === b.mode) ||
    !chars(b.favorites) ||
    !chars(b.review) ||
    !Array.isArray(b.custom) ||
    !b.custom.every(group) ||
    !isObject(s) ||
    !only(s, ['penOnly', 'grid', 'width', 'goal', 'speed']) ||
    typeof s.penOnly !== 'boolean' ||
    !['米字格', '田字格', '方格'].some((g) => g === s.grid) ||
    ![1, 2, 3].some((n) => n === s.width) ||
    ![5, 10, 15, 20].some((n) => n === s.goal) ||
    ![0.6, 1, 1.5].some((n) => n === s.speed) ||
    !isObject(b.drafts) ||
    !isObject(b.journal)
  )
    return false;

  for (const [topic, text] of Object.entries(b.drafts)) {
    if (!/^[\u4e00-\u9fff]{1,30}$/.test(topic) || typeof text !== 'string' || text.length > 600) return false;
  }
  for (const [date, day] of Object.entries(b.journal)) {
    if (!validDate(date) || !isObject(day)) return false;
    for (const [char, counts] of Object.entries(day)) {
      if (
        !Object.hasOwn(dict, char) ||
        !isObject(counts) ||
        !only(counts, ['trace', 'copy', 'dictate', 'miss']) ||
        !Object.keys(counts).length ||
        !Object.values(counts).every((n) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0)
      )
        return false;
    }
  }
  return (
    validSignatures(b.journal as Book['journal'], b.signatures) &&
    validReflections(b.journal as Book['journal'], b.reflections)
  );
}

function summary(book: Book) {
  const days = Object.values(book.journal)
    .map(completed)
    .filter((c) => c.length);
  const count = new Set(days.flat()).size;
  const drafts = Object.values(book.drafts).filter((t) => t.trim()).length;
  const notes = Object.values(book.reflections || {}).filter((t) => t.trim()).length;
  return (
    '练习 ' +
    days.length +
    ' 天，' +
    count +
    ' 个字，' +
    drafts +
    ' 篇草稿' +
    (notes ? '，' + notes + ' 则观画随笔' : '')
  );
}

export function Transfer({
  book,
  dict,
  onRestore,
}: {
  book: Book;
  dict: Dictionary;
  onRestore: (b: Book) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, preview] = useState<Backup>();
  const [busy, working] = useState(false);
  const [error, report] = useState('');
  const [notice, inform] = useState('');

  function download() {
    report('');
    inform('');
    try {
      const now = new Date();
      const data: Backup = { format: key, savedAt: now.toISOString(), book };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download =
        '拾字备份-' + today(now) + '-' + now.toTimeString().slice(0, 8).replaceAll(':', '') + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      inform('请把备份保存到「文件」，换设备时选择这个 JSON 文件即可恢复。');
    } catch {
      report('无法下载备份，请用 Safari 打开网页再试。');
    }
  }

  async function read(file?: File) {
    if (!file) return;
    working(true);
    preview(undefined);
    report('');
    inform('');
    try {
      if (file.size > 16 * 1024 * 1024) {
        report('文件过大，请选择拾字导出的备份。');
        return;
      }
      const data: unknown = JSON.parse(await file.text());
      if (!isBackup(data, dict)) throw new Error('Invalid backup');
      preview(data);
    } catch {
      report('无法读取这份备份，请选择拾字导出的 JSON 文件。本机记录未更改。');
    } finally {
      working(false);
    }
  }

  function restore() {
    if (!pending) return;
    const restored = pending.book;
    try {
      localStorage.setItem(key, JSON.stringify(restored));
    } catch {
      report('无法写入浏览器空间，本机记录未更改。请检查可用空间和浏览器设置。');
      return;
    }
    report('');
    preview(undefined);
    inform('已恢复备份。');
    onRestore(restored);
  }

  return (
    <section className="transfer" aria-label="进度备份">
      <h3>进度备份</h3>
      <p className="muted">
        备份包含练习记录、藏画、观画随笔、题名进度、知识小测、收藏、复习本、自建字帖、设置和语文草稿。请自行保管，文件不会上传。
      </p>
      <input
        type="file"
        ref={input}
        hidden
        accept=".json,application/json"
        aria-label="选择拾字备份"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          void read(f);
        }}
      />
      <div className="transfer-buttons">
        <button type="button" className="soft" onClick={download}>
          <Download size={18} />
          导出备份
        </button>
        <button type="button" className="soft" disabled={busy} onClick={() => input.current?.click()}>
          <Upload size={18} />
          {busy ? '读取中…' : '导入备份'}
        </button>
      </div>
      {pending && (
        <div className="transfer-preview" role="region" aria-label="确认恢复进度">
          <strong>备份日期 {today(new Date(pending.savedAt))}</strong>
          <p>备份 · {summary(pending.book)}</p>
          <p>本机 · {summary(book)}</p>
          <p className="transfer-warning">
            恢复会替换当前浏览器中的全部进度和草稿。请先导出要保留的本机记录。
          </p>
          <div className="transfer-buttons">
            <button
              type="button"
              className="soft"
              onClick={() => {
                preview(undefined);
                report('');
                inform('');
              }}
            >
              取消
            </button>
            <button type="button" className="primary" onClick={restore}>
              确认替换
            </button>
          </div>
        </div>
      )}
      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="transfer-warning" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
