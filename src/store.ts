import { useSyncExternalStore } from 'react';
import { seed } from './data/seed';
import type { Db } from './data/types';

/**
 * The whole "backend" for now: one object kept in this browser. Screens read it
 * with `useDb` and change it with `act`. To go live, replace `act` with API calls.
 */
const KEY = 'blume-admin-v1';
export const ADMIN = 'You';

const load = (): Db => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return { ...seed(), ...JSON.parse(saved) };
  } catch { /* A damaged copy is replaced with fresh demo data. */ }
  return seed();
};

let db = load();
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

function commit(next: Db) {
  db = next;
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch { toast('This browser is out of space, so the last change will be lost on refresh.', { bad: true }); }
  listeners.forEach((f) => f());
}

// Public pages open in another tab update the moment something is published.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) { db = load(); listeners.forEach((f) => f()); }
});

export const useDb = () => useSyncExternalStore(subscribe, () => db);
export const getDb = () => db;
export const uid = () => Math.random().toString(36).slice(2, 10);

/** Changes something, records it in the activity log, and offers to undo it. */
export function act(what: string, area: string, change: (draft: Db) => void, opts: { silent?: boolean; undo?: boolean } = {}) {
  const before = db;
  const draft = structuredClone(db);
  change(draft);
  draft.audit = [{ id: uid(), who: ADMIN, what, area, at: Date.now() }, ...draft.audit].slice(0, 400);
  commit(draft);
  if (!opts.silent) toast(what, opts.undo === false ? {} : { undo: () => { commit(before); toast('Undone'); } });
}

/** A change from the public site: nobody on the team did it, so it isn't logged. */
export function submit(change: (draft: Db) => void) {
  const draft = structuredClone(db);
  change(draft);
  commit(draft);
}

export function resetDb() { commit(seed()); toast('Demo data is back to the start'); }

/* Toasts */
export interface Toast { id: string; text: string; bad?: boolean; undo?: () => void }
let toasts: Toast[] = [];
const toastListeners = new Set<() => void>();
const emit = (next: Toast[]) => { toasts = next; toastListeners.forEach((f) => f()); };
export function dismiss(id: string) { emit(toasts.filter((t) => t.id !== id)); }
export function toast(text: string, opts: Partial<Toast> = {}) {
  const id = uid();
  emit([...toasts.slice(-2), { id, text, ...opts }]);
  setTimeout(() => dismiss(id), opts.undo ? 7000 : 4000);
}
export const useToasts = () =>
  useSyncExternalStore((f) => { toastListeners.add(f); return () => { toastListeners.delete(f); }; }, () => toasts);
