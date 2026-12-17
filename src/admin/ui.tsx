import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, MoreHorizontal, Pause, Play, Search, Upload, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { saveFile, useFile } from '../lib/files';
import { Ghost } from '../shared/art';
import { toast } from '../store';

export function Button({ kind = 'soft', icon, children, className = '', ...rest }: { kind?: 'main' | 'soft' | 'plain' | 'danger'; icon?: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} className={`btn ${kind} ${className}`}>{icon}{children}</button>;
}

export function PageHead({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  useEffect(() => { document.title = `${title} · Blume admin`; }, [title]);
  return <header className="page-head"><div><h1>{title}</h1>{note && <p>{note}</p>}</div>{children && <div className="actions">{children}</div>}</header>;
}

export const Panel = ({ title, note, action, children, className = '' }: { title?: string; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`panel ${className}`}>{(title || action) && <header><div>{title && <h2>{title}</h2>}{note && <p>{note}</p>}</div>{action}</header>}{children}</section>
);

const tones: Record<string, string> = {
  active: 'good', live: 'good', published: 'good', paid: 'good', done: 'good', sent: 'good', closed: 'idle', trial: 'info', rolling: 'info', scheduled: 'info', working: 'info', waiting: 'info', review: 'info', invited: 'info',
  suspended: 'warn', past_due: 'warn', paused: 'warn', new: 'warn', open: 'warn', banned: 'bad', failed: 'bad', rejected: 'bad', high: 'bad',
};
const names: Record<string, string> = { past_due: 'Payment failed', rolling: 'Rolling out', review: 'In review', none: 'Free', working: 'In progress', waiting: 'Waiting for reply', high: 'Urgent' };
export const Badge = ({ value }: { value: string }) => <span className={`badge ${tones[value] ?? 'idle'}`}>{names[value] ?? value[0].toUpperCase() + value.slice(1)}</span>;

/* Form controls */
export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error ? <em role="alert">{error}</em> : hint && <small>{hint}</small>}</label>;
}
export const Input = ({ error, ...p }: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) => <input {...p} aria-invalid={error || undefined} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} />;
export const Area = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={4} {...p} />;
export function Toggle({ on, onChange, label, note }: { on: boolean; onChange: (v: boolean) => void; label: string; note?: string }) {
  return <button type="button" role="switch" aria-checked={on} className="toggle" onClick={() => onChange(!on)}><span><b>{label}</b>{note && <small>{note}</small>}</span><i /></button>;
}
export function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: readonly (T | [T, string])[]; onChange: (v: T) => void; label: string }) {
  return <div className="segments" role="group" aria-label={label}>{options.map((o) => { const [v, n] = Array.isArray(o) ? o : [o, o]; return <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{n}</button>; })}</div>;
}
export const SearchBox = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <label className="search"><Search /><input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></label>
);

/* Windows over the page. <dialog> gives focus trapping and Escape for free. */
export function Dialog({ title, onClose, children, footer, side = false, wide = false }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; side?: boolean; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className={`dialog${side ? ' side' : ''}${wide ? ' wide' : ''}`} aria-labelledby={id} onClose={(e) => { if (e.target === ref.current) onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="dialog-in"><header><h2 id={id}>{title}</h2><button type="button" className="icon-btn" onClick={() => ref.current?.close()} aria-label="Close"><X /></button></header>
        <div className="dialog-body">{children}</div>{footer && <footer>{footer}</footer>}</div>
    </dialog>
  );
}
export interface Ask { title: string; text: string; yes: string; danger?: boolean; input?: { label: string; value?: string; needed?: boolean }; type?: string; run: (text: string) => void }
export function Confirm({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const [text, setText] = useState(ask.input?.value ?? ''), [typed, setTyped] = useState('');
  const ok = (!ask.input?.needed || text.trim()) && (!ask.type || typed.trim() === ask.type);
  return (
    <Dialog title={ask.title} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind={ask.danger ? 'danger' : 'main'} disabled={!ok} onClick={() => { onClose(); ask.run(text.trim()); }}>{ask.yes}</Button></>}>
      <p>{ask.text}</p>
      {ask.input && <Field label={ask.input.label}><Area rows={3} value={text} onChange={(e) => setText(e.target.value)} /></Field>}
      {ask.type && <Field label={`Type “${ask.type}” to continue`}><Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></Field>}
    </Dialog>
  );
}

export interface Action { label: string; icon?: ReactNode; danger?: boolean; run: () => void }
/** The three-dot menu, drawn in the top layer so tables can't cut it off. */
export function Menu({ items, label = 'More actions' }: { items: (Action | false)[]; label?: string }) {
  const id = useId(), btn = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null);
  const place = () => {
    const r = btn.current!.getBoundingClientRect(), p = pop.current!;
    const tall = p.offsetHeight;
    p.style.left = `${Math.max(8, r.right - p.offsetWidth)}px`;
    p.style.top = `${r.bottom + tall + 8 > innerHeight ? Math.max(8, r.top - tall - 4) : r.bottom + 4}px`;
  };
  return <span className="menu" onClick={(e) => e.stopPropagation()}>
    <button ref={btn} type="button" className="icon-btn" popoverTarget={id} aria-label={label}><MoreHorizontal /></button>
    <div ref={pop} id={id} popover="auto" className="menu-pop" onToggle={(e) => { if (e.newState === 'open') place(); }}>
      {items.filter((i): i is Action => !!i).map((i) => <button key={i.label} type="button" className={i.danger ? 'danger' : ''} onClick={() => { pop.current?.hidePopover(); i.run(); }}>{i.icon}{i.label}</button>)}
    </div></span>;
}

/* Tables */
export interface Column<T> { key: string; name: string; cell: (row: T) => ReactNode; sort?: (row: T) => string | number; right?: boolean; small?: boolean }
export function Table<T extends { id: string }>({ rows, columns, onOpen, empty, pick, setPick, per = 12, first }: {
  rows: T[]; columns: Column<T>[]; onOpen?: (row: T) => void; empty: string; pick?: string[]; setPick?: (ids: string[]) => void; per?: number; first?: [string, 1 | -1];
}) {
  const [order, setOrder] = useState<[string, 1 | -1] | undefined>(first), [page, setPage] = useState(0);
  const sorted = useMemo(() => {
    const by = columns.find((c) => c.key === order?.[0])?.sort;
    if (!by || !order) return rows;
    return [...rows].sort((a, b) => { const x = by(a), y = by(b); return (x < y ? -1 : x > y ? 1 : 0) * order[1]; });
  }, [rows, order, columns]);
  const pages = Math.max(1, Math.ceil(sorted.length / per)), now = Math.min(page, pages - 1), shown = sorted.slice(now * per, (now + 1) * per);
  if (!rows.length) return <Empty text={empty} />;
  const all = !!pick && shown.every((r) => pick.includes(r.id));
  return (
    <>
      <div className="table-wrap"><table>
        <thead><tr>
          {pick && setPick && <th className="check"><input type="checkbox" checked={all} aria-label="Select everyone on this page" onChange={() => setPick(all ? pick.filter((id) => !shown.some((r) => r.id === id)) : [...new Set([...pick, ...shown.map((r) => r.id)])])} /></th>}
          {columns.map((c) => <th key={c.key} className={`${c.right ? 'right' : ''}${c.small ? ' hide-small' : ''}`} aria-sort={order?.[0] === c.key ? (order[1] > 0 ? 'ascending' : 'descending') : undefined}>
            {c.sort ? <button type="button" onClick={() => setOrder([c.key, order?.[0] === c.key ? (-order[1] as 1 | -1) : 1])}>{c.name}{order?.[0] === c.key && (order[1] > 0 ? <ArrowUp /> : <ArrowDown />)}</button> : c.name}</th>)}
        </tr></thead>
        <tbody>{shown.map((r) => <tr key={r.id} className={onOpen ? 'opens' : ''} onClick={(e) => { if (onOpen && !(e.target as HTMLElement).closest('button, a, input, .menu')) onOpen(r); }}>
          {pick && setPick && <td className="check"><input type="checkbox" checked={pick.includes(r.id)} aria-label="Select this row" onChange={() => setPick(pick.includes(r.id) ? pick.filter((x) => x !== r.id) : [...pick, r.id])} /></td>}
          {columns.map((c) => <td key={c.key} className={`${c.right ? 'right' : ''}${c.small ? ' hide-small' : ''}`}>{c.cell(r)}</td>)}
        </tr>)}</tbody>
      </table></div>
      {pages > 1 && <div className="pager"><span>{now * per + 1} to {Math.min(sorted.length, (now + 1) * per)} of {sorted.length}</span><button type="button" className="icon-btn" disabled={!now} onClick={() => setPage(now - 1)} aria-label="Page before"><ChevronLeft /></button><button type="button" className="icon-btn" disabled={now === pages - 1} onClick={() => setPage(now + 1)} aria-label="Next page"><ChevronRight /></button></div>}
    </>
  );
}
export const Empty = ({ text, children }: { text: string; children?: ReactNode }) => <div className="empty"><Ghost id="calm" size={84} live /><p>{text}</p>{children}</div>;

export function Person({ name, sub, avatar, onClick }: { name: string; sub?: ReactNode; avatar: string; onClick?: () => void }) {
  const inner = <><Ghost id={avatar} size={38} /><span><b>{name}</b>{sub && <small>{sub}</small>}</span></>;
  return onClick ? <button type="button" className="person who" onClick={onClick}>{inner}</button> : <span className="person who">{inner}</span>;
}

export const Stat = ({ label, value, note, up }: { label: string; value: string; note?: string; up?: boolean }) => (
  <div className="stat"><span>{label}</span><b>{value}</b>{note && <small className={up === undefined ? '' : up ? 'up' : 'down'}>{up !== undefined && (up ? <ArrowUp /> : <ArrowDown />)}{note}</small>}</div>
);

/** Drop a file or pick one. Gives back an id the rest of the app can show. */
export function Drop({ accept, label, hint, onFile, max = 20 }: { accept: 'image' | 'audio'; label: string; hint?: string; onFile: (id: string, file: File) => void; max?: number }) {
  const [over, setOver] = useState(false), [busy, setBusy] = useState(false), input = useRef<HTMLInputElement>(null);
  const take = async (file?: File) => {
    if (!file) return;
    // SVG can carry scripts, so only plain pictures are taken.
    if (!file.type.startsWith(`${accept}/`) || file.type.includes('svg')) return toast(`That isn't ${accept === 'image' ? 'a picture we can use. Try PNG, JPG or WebP' : 'a sound file'}.`, { bad: true });
    if (file.size > max * 1e6) return toast(`That file is bigger than ${max} MB.`, { bad: true });
    setBusy(true);
    try { onFile(await saveFile(file), file); } catch { toast('This browser couldn\'t keep the file.', { bad: true }); } finally { setBusy(false); if (input.current) input.current.value = ''; }
  };
  return (
    <button type="button" className={`drop${over ? ' over' : ''}`} onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
      <Upload /><span><b>{busy ? 'Saving…' : label}</b><small>{hint ?? 'Drop it here, or click to choose'}</small></span>
      <input ref={input} type="file" accept={accept === 'image' ? 'image/png,image/jpeg,image/webp' : 'audio/*'} hidden onClick={(e) => e.stopPropagation()} onChange={(e) => take(e.target.files?.[0])} />
    </button>
  );
}

let playing: HTMLAudioElement | undefined;
/** Only one sound at a time, anywhere in the admin. */
export function Listen({ src, name }: { src: string; name: string }) {
  const url = useFile(src), ref = useRef<HTMLAudioElement>(null), [on, setOn] = useState(false);
  return <><button type="button" className="icon-btn filled" onClick={() => {
    const a = ref.current!;
    if (!a.paused) return a.pause();
    if (playing !== a) playing?.pause();
    playing = a;
    a.play().catch(() => toast('That sound can\'t be played.', { bad: true }));
  }} aria-label={`${on ? 'Pause' : 'Play'} ${name}`}>{on ? <Pause /> : <Play />}</button><audio ref={ref} src={url} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} /></>;
}
export function Picture({ src, alt = '' }: { src?: string; alt?: string }) { const url = useFile(src); return url ? <img src={url} alt={alt} /> : null; }
