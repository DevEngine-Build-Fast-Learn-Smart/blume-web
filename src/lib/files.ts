import { useEffect, useState } from 'react';
import { withBase } from './base';

/** Uploaded files live in IndexedDB, since localStorage is far too small. */
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('blume-files', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});

export async function saveFile(file: Blob): Promise<string> {
  const id = `file:${crypto.randomUUID()}`;
  const db = await open();
  await new Promise<void>((ok, no) => {
    const t = db.transaction('files', 'readwrite');
    t.objectStore('files').put(file, id);
    t.oncomplete = () => ok();
    t.onerror = () => no(t.error);
  });
  return id;
}

async function readFile(id: string): Promise<Blob | undefined> {
  const db = await open();
  return new Promise((ok, no) => {
    const r = db.transaction('files').objectStore('files').get(id);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}

/** Turns a saved file id, or an ordinary path, into something <img> can show. */
export function useFile(src?: string): string | undefined {
  const [url, setUrl] = useState(src?.startsWith('file:') ? undefined : src && withBase(src));
  useEffect(() => {
    if (!src?.startsWith('file:')) { setUrl(src && withBase(src)); return; }
    let made: string | undefined, gone = false;
    readFile(src).then((b) => { if (b && !gone) setUrl((made = URL.createObjectURL(b))); }).catch(() => {});
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [src]);
  return url;
}

export function download(name: string, text: string, type = 'text/csv') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]);
  // A leading = + - @ would run as a formula when opened in a spreadsheet.
  const cell = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  return [keys.join(','), ...rows.map((r) => keys.map((k) => cell(r[k])).join(','))].join('\n');
}
