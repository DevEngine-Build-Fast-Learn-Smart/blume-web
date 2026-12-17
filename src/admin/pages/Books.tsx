import { ArrowDown, ArrowLeft, ArrowUp, Copy, Eye, ImageOff, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Actor, Book, BookPage } from '../../data/types';
import { date, num, plural } from '../../lib/format';
import { ActorArt, MOODS } from '../../shared/art';
import { Cover } from '../../site/Cover';
import { StoryReader } from '../../site/StoryReader';
import '../../styles/reader.css';
import { act, uid, useDb } from '../../store';
import { Area, Badge, Button, Confirm, Dialog, Drop, Empty, Field, Input, Listen, Menu, PageHead, Panel, SearchBox, Segments, Select, type Ask } from '../ui';
import { withBase } from '../../lib/base';

const blankPage = (): BookPage => ({ text: '', scene: 'content', cast: [{ kind: 'ghost', mood: 'content', size: 140 }] });

export default function Books() {
  const db = useDb(), [params, setParams] = useSearchParams(), [q, setQ] = useState(''), [state, setState] = useState<'all' | 'published' | 'draft'>('all'), [shelf, setShelf] = useState('all');
  const [ask, setAsk] = useState<Ask | null>(null), [making, setMaking] = useState(false), [shelves, setShelves] = useState(false), [read, setRead] = useState<Book | null>(null);
  const open = (id?: string) => setParams(id ? { open: id } : {}), editing = db.books.find((b) => b.id === params.get('open'));
  if (editing) return <Editor key={editing.id} book={editing} onBack={() => open()} />;
  const rows = db.books.filter((b) => (state === 'all' || b.status === state) && (shelf === 'all' || b.shelves.includes(shelf)) && `${b.title} ${b.description}`.toLowerCase().includes(q.trim().toLowerCase()));
  return <><PageHead title="Storybooks" note="Published books show on the website's shelf straight away."><Button onClick={() => setShelves(true)}>Categories</Button><Button kind="main" icon={<Plus />} onClick={() => setMaking(true)}>New storybook</Button></PageHead>
    <div className="filters"><SearchBox value={q} onChange={setQ} placeholder="Find a story" /><Segments label="State" value={state} onChange={setState} options={[['all', 'All'], ['published', 'Published'], ['draft', 'Drafts']]} /><Select aria-label="Category" value={shelf} onChange={(e) => setShelf(e.target.value)}><option value="all">Every category</option>{db.shelves.map((s) => <option key={s}>{s}</option>)}</Select></div>
    {rows.length ? <div className="books">{rows.map((b) => <article key={b.id} className="book-card"><button onClick={() => open(b.id)} aria-label={`Edit ${b.title}`}><Cover book={b} /></button><footer><Badge value={b.status} /><Menu label={`Actions for ${b.title}`} items={[
      !!b.pages.length && { label: 'Read it', icon: <Eye />, run: () => setRead(b) },
      { label: b.status === 'published' ? 'Take off the shelf' : 'Publish', run: () => publish(b) },
      { label: 'Make a copy', icon: <Copy />, run: () => act(`Copied “${b.title}”`, 'Storybooks', (d) => d.books.unshift({ ...structuredClone(b), id: uid(), title: `${b.title} (copy)`, status: 'draft', reads: 0, updated: Date.now() })) },
      { label: 'Delete', icon: <Trash2 />, danger: true, run: () => setAsk({ title: `Delete “${b.title}”?`, text: 'The book, its pages and its place on the website go away.', yes: 'Delete', danger: true, run: () => act(`Deleted “${b.title}”`, 'Storybooks', (d) => { d.books = d.books.filter((x) => x.id !== b.id); }) }) },
    ]} /></footer><small>{plural(b.pages.length, 'page')}, {num(b.reads)} reads (sample). Updated {date(b.updated)}</small></article>)}</div> : <Panel><Empty text="No stories here yet." /></Panel>}
    {making && <NewBook onClose={() => setMaking(false)} onMade={open} />}{shelves && <Shelves onClose={() => setShelves(false)} />}{read && <StoryReader book={read} onClose={() => setRead(null)} />}{ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}</>;
}

function publish(b: Book) { const next = b.status === 'published' ? 'draft' : 'published'; act(next === 'published' ? `Published “${b.title}”` : `Took “${b.title}” off the shelf`, 'Storybooks', (d) => { d.books.find((x) => x.id === b.id)!.status = next; }); }

function NewBook({ onClose, onMade }: { onClose: () => void; onMade: (id: string) => void }) {
  const db = useDb(), [title, setTitle] = useState(''), [about, setAbout] = useState(''), [mood, setMood] = useState('content'), [cover, setCover] = useState<string>(), [on, setOn] = useState<string[]>([]);
  return <Dialog title="New storybook" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="main" disabled={!title.trim()} onClick={() => { const id = uid(); act(`Started “${title.trim()}”`, 'Storybooks', (d) => d.books.unshift({ id, title: title.trim(), description: about.trim(), coverMood: mood, cover: { kind: 'ghost', mood, size: 150 }, coverImage: cover, shelves: on, pages: [blankPage()], status: 'draft', access: 'free', reads: 0, updated: Date.now() })); onMade(id); }}>Start writing</Button></>}>
    <Field label="Title"><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} /></Field><Field label="What is it about?"><Input value={about} onChange={(e) => setAbout(e.target.value)} /></Field><Field label="Cover colour and ghost"><Select value={mood} onChange={(e) => setMood(e.target.value)}>{MOODS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field><br />
    <Drop accept="image" label={cover ? 'Cover added. Choose another?' : 'Upload your own cover'} hint="Optional. Tall pictures look best" onFile={setCover} /><h3>Categories</h3><Chips all={db.shelves} on={on} onChange={setOn} /></Dialog>;
}
const Chips = ({ all, on, onChange }: { all: string[]; on: string[]; onChange: (v: string[]) => void }) => <div className="chips">{all.map((s) => <button key={s} type="button" className="chip" aria-pressed={on.includes(s)} onClick={() => onChange(on.includes(s) ? on.filter((x) => x !== s) : [...on, s])}>{s}</button>)}</div>;

function Shelves({ onClose }: { onClose: () => void }) {
  const db = useDb(), [name, setName] = useState(''), clean = name.trim().toLowerCase();
  return <Dialog title="Categories" onClose={onClose}><form className="row" onSubmit={(e) => { e.preventDefault(); if (clean && !db.shelves.includes(clean)) act(`Added the category ${clean}`, 'Storybooks', (d) => d.shelves.push(clean)); setName(''); }}><div style={{ flex: 1 }}><Input aria-label="New category" placeholder="New category" value={name} onChange={(e) => setName(e.target.value)} /></div><Button type="submit" disabled={!clean || db.shelves.includes(clean)}>Add</Button></form>
    <div className="list">{db.shelves.map((s) => <div key={s}><span className="grow"><b>{s}</b><small>{plural(db.books.filter((b) => b.shelves.includes(s)).length, 'book')}</small></span><button className="icon-btn" aria-label={`Remove ${s}`} onClick={() => act(`Removed the category ${s}`, 'Storybooks', (d) => { d.shelves = d.shelves.filter((x) => x !== s); d.books.forEach((b) => { b.shelves = b.shelves.filter((x) => x !== s); }); })}><Trash2 /></button></div>)}</div></Dialog>;
}

/** Edits a copy, so nothing changes for readers until it's saved. */
function Editor({ book, onBack }: { book: Book; onBack: () => void }) {
  const db = useDb(), [b, setB] = useState(book), [at, setAt] = useState(0), [read, setRead] = useState(false), [ask, setAsk] = useState<Ask | null>(null);
  const dirty = JSON.stringify({ ...b, status: '', updated: 0 }) !== JSON.stringify({ ...book, status: '', updated: 0 }), page = b.pages[at];
  useEffect(() => { if (!dirty) return; const stop = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', stop); return () => removeEventListener('beforeunload', stop); }, [dirty]);
  const setPage = (change: Partial<BookPage>) => setB({ ...b, pages: b.pages.map((p, i) => (i === at ? { ...p, ...change } : p)) });
  const move = (d: number) => { const pages = [...b.pages], to = at + d; [pages[at], pages[to]] = [pages[to], pages[at]]; setB({ ...b, pages }); setAt(to); };
  const setActor = (i: number, a: Actor) => setPage({ cast: page.cast.map((x, k) => (k === i ? a : x)) });
  const save = (status = book.status) => act(status !== book.status ? `Published “${b.title}”` : `Saved “${b.title}”`, 'Storybooks', (d) => { const i = d.books.findIndex((x) => x.id === b.id); d.books[i] = { ...b, status, updated: Date.now() }; });
  const empty = b.pages.some((p) => !p.text.trim()) || !b.pages.length;
  return <><PageHead title={b.title || 'Untitled'} note={<><Badge value={book.status} /> {dirty ? 'You have changes that aren\'t saved.' : 'Everything is saved.'}</>}><Button icon={<ArrowLeft />} onClick={() => (dirty ? setAsk({ title: 'Leave without saving?', text: 'Your changes to this book will be lost.', yes: 'Leave', danger: true, run: onBack }) : onBack())}>All stories</Button><Button icon={<Eye />} disabled={!b.pages.length} onClick={() => setRead(true)}>Read it</Button><Button disabled={!dirty || !b.title.trim()} kind={book.status === 'published' ? 'main' : 'soft'} onClick={() => save()}>Save</Button>{book.status === 'draft' && <Button kind="main" disabled={empty || !b.title.trim()} title={empty ? 'Every page needs words first' : undefined} onClick={() => save('published')}>Publish</Button>}</PageHead>
    <div className="editor">
      <Panel title="Pages"><div className="page-list">{b.pages.map((p, i) => <button key={i} className={i === at ? 'on' : ''} onClick={() => setAt(i)}><img src={withBase(`/art/scenes/${p.scene}.svg`)} alt="" /><span>{i + 1}. {p.text || 'Empty page'}</span></button>)}</div><br /><Button icon={<Plus />} onClick={() => { setB({ ...b, pages: [...b.pages, blankPage()] }); setAt(b.pages.length); }}>Add page</Button></Panel>
      {page ? <Panel title={`Page ${at + 1}`} action={<span className="row"><button className="icon-btn" disabled={!at} onClick={() => move(-1)} aria-label="Move this page earlier"><ArrowUp /></button><button className="icon-btn" disabled={at === b.pages.length - 1} onClick={() => move(1)} aria-label="Move this page later"><ArrowDown /></button><button className="icon-btn" disabled={b.pages.length < 2} onClick={() => { setB({ ...b, pages: b.pages.filter((_, i) => i !== at) }); setAt(Math.max(0, at - 1)); }} aria-label="Delete this page"><Trash2 /></button></span>}>
        <div className="stage grown" style={{ backgroundImage: `url(${withBase(`/art/scenes/${page.scene}.svg`)})` }}>{page.cast.map((a, i) => <ActorArt key={`${i}${JSON.stringify(a)}`} actor={a} />)}</div><br />
        <Field label="Words on this page" hint={`${page.text.length} letters. Around 200 reads well aloud.`}><Area rows={5} value={page.text} onChange={(e) => setPage({ text: e.target.value })} /></Field>
        <div className="field"><span>Mori's voice</span>{page.audio ? <div className="row"><Listen key={page.audio} src={page.audio} name={`page ${at + 1}`} /><span style={{ flex: 1 }}>Recording added</span><Button kind="plain" icon={<X />} onClick={() => setPage({ audio: undefined })}>Remove</Button></div> : <Drop accept="audio" label="Upload the recording" hint="MP3 or M4A. Without one, the page is read silently" onFile={(audio) => setPage({ audio })} />}</div>
        <div className="field"><span>Background</span><div className="scenes">{MOODS.map((m) => <button key={m.id} aria-pressed={page.scene === m.id} aria-label={m.name} title={m.name} onClick={() => setPage({ scene: m.id })}><img src={withBase(`/art/scenes/${m.id}.svg`)} alt="" /></button>)}</div></div>
        <div className="field"><span>Who is on the page</span><div className="list">{page.cast.map((a, i) => <div key={i}><Select aria-label="Character" value={a.kind} onChange={(e) => { const k = e.target.value; setActor(i, k === 'mori' ? { kind: 'mori' } : k === 'flower' ? { kind: 'flower', type: 'daisy', mood: 'joyful', size: 130 } : { kind: 'ghost', mood: 'content', size: 140 }); }}><option value="ghost">Ghost</option><option value="mori">Mori</option><option value="flower">Flower</option></Select>
          {a.kind !== 'mori' && <Select aria-label="Colour" value={a.mood} onChange={(e) => setActor(i, { ...a, mood: e.target.value })}>{MOODS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select>}{a.kind === 'ghost' && <Select aria-label="Face" value={a.face ?? a.mood} onChange={(e) => setActor(i, { ...a, face: e.target.value })}>{MOODS.map((m) => <option key={m.id} value={m.id}>{m.name} face</option>)}</Select>}{a.kind === 'flower' && <Select aria-label="Flower" value={a.type} onChange={(e) => setActor(i, { ...a, type: e.target.value })}>{['daisy', 'tulip', 'cosmos', 'blossom', 'rose'].map((t) => <option key={t}>{t}</option>)}</Select>}<button className="icon-btn" aria-label="Remove" onClick={() => setPage({ cast: page.cast.filter((_, k) => k !== i) })}><X /></button></div>)}</div>{page.cast.length < 3 && <Button kind="plain" icon={<Plus />} onClick={() => setPage({ cast: [...page.cast, { kind: 'ghost', mood: 'calm', size: 120 }] })}>Add a character</Button>}</div>
      </Panel> : <Panel><Empty text="Add a first page to begin." /></Panel>}
      <Panel title="Cover and details"><div style={{ width: 210, maxWidth: '100%', margin: '0 auto 18px' }}><Cover book={b} /></div><Drop accept="image" label="Upload a cover" onFile={(coverImage) => setB({ ...b, coverImage })} />{b.coverImage && <Button kind="plain" icon={<ImageOff />} onClick={() => setB({ ...b, coverImage: undefined })}>Use the ghost cover</Button>}
        <Field label="Title"><Input value={b.title} onChange={(e) => setB({ ...b, title: e.target.value })} /></Field><Field label="Description"><Area rows={3} value={b.description} onChange={(e) => setB({ ...b, description: e.target.value })} /></Field><Field label="Cover colour"><Select value={b.coverMood} onChange={(e) => setB({ ...b, coverMood: e.target.value })}>{MOODS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field><Field label="Who can read it"><Select value={b.access} onChange={(e) => setB({ ...b, access: e.target.value as Book['access'] })}><option value="free">Everyone</option><option value="plus">Plus members</option></Select></Field><div className="field"><span>Categories</span><Chips all={db.shelves} on={b.shelves} onChange={(s) => setB({ ...b, shelves: s })} /></div></Panel>
    </div>{read && <StoryReader book={b} onClose={() => setRead(false)} />}{ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}</>;
}
