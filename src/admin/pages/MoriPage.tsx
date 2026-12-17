import { Pencil, Plus, RotateCcw, Send, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Mori as MoriType, Reply } from '../../data/types';
import { Mori } from '../../shared/art';
import { act, uid, useDb } from '../../store';
import { Area, Badge, Button, Confirm, Dialog, Field, Input, PageHead, Panel, Segments, Select, Toggle, type Ask } from '../ui';

const list = (s: string) => s.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);
const tidy = (s: string) => s.toLowerCase().replace(/[’‘]/g, '\'');
/** The safety check always runs first, whatever else is set up. */
function answer(m: MoriType, text: string): { text: string; why: string; alert?: boolean } {
  const said = tidy(text), danger = list(m.crisisWords).find((w) => said.includes(tidy(w)));
  if (danger) return { text: m.crisisReply, why: `Safety reply, because of “${danger}”`, alert: true };
  const hit = m.replies.find((r) => r.live && list(r.words).some((w) => new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'u').test(said)));
  const rest = hit ?? m.replies.find((r) => r.live && !r.words.trim());
  return rest ? { text: rest.text, why: `Reply: ${rest.topic}` } : { text: 'I\'m here.', why: 'No reply matched' };
}

export default function MoriPage() {
  const db = useDb(), [m, setM] = useState(db.mori), [tab, setTab] = useState<'character' | 'replies' | 'safety'>('character'), [reply, setReply] = useState<Reply | null>(null), [ask, setAsk] = useState<Ask | null>(null);
  // Replies and the main switch save at once; the rest waits for Save.
  useEffect(() => setM((x) => ({ ...x, replies: db.mori.replies, live: db.mori.live })), [db.mori]);
  const dirty = JSON.stringify(m) !== JSON.stringify(db.mori), set = (x: Partial<MoriType>) => setM({ ...m, ...x });
  const saveReplies = (what: string, f: (r: Reply[]) => Reply[]) => act(what, 'Mori AI', (d) => { d.mori.replies = f(d.mori.replies); });
  return <><PageHead title="Mori AI" note="How Mori sounds, what Mori says, and when Mori must step back. Try any change here before you save it."><Button disabled={!dirty} onClick={() => setM(db.mori)}>Undo changes</Button><Button kind="main" disabled={!dirty || !m.crisisReply.trim() || !list(m.crisisWords).length} onClick={() => act('Updated Mori', 'Mori AI', (d) => { d.mori = m; })}>Save Mori</Button></PageHead>
    <div className="cols"><div className="w7 stack"><Segments label="Section" value={tab} onChange={setTab} options={[['character', 'Character'], ['replies', 'Written replies'], ['safety', 'Safety']]} />
      {tab === 'character' && <><Panel><Toggle label="Mori is awake" note={db.mori.live ? 'People can talk to Mori' : 'The app shows Mori sleeping, with helplines still open'} on={db.mori.live} onChange={(v) => act(v ? 'Woke Mori up' : 'Let Mori sleep', 'Mori AI', (d) => { d.mori.live = v; })} /></Panel>
        <Panel title="Voice and manner"><div className="pair"><Field label="Manner"><Select value={m.style} onChange={(e) => set({ style: e.target.value })}>{['Gentle', 'Playful', 'Practical', 'Quiet'].map((s) => <option key={s}>{s}</option>)}</Select></Field><Field label="Model" hint="No AI is connected in this phase"><Select value={m.model} onChange={(e) => set({ model: e.target.value })}><option>Written replies (no AI model yet)</option><option>AI model, when the backend is ready</option></Select></Field></div><Field label="First words"><Input value={m.greeting} onChange={(e) => set({ greeting: e.target.value })} /></Field><Field label="Who Mori is" hint="Instructions for the AI model, once there is one"><Area rows={7} value={m.prompt} onChange={(e) => set({ prompt: e.target.value })} /></Field></Panel>
        <Panel title="Limits"><Field label={`Surprise: ${m.temperature.toFixed(1)}`} hint="Low keeps Mori steady. High makes Mori less predictable."><input type="range" min="0" max="1" step="0.1" value={m.temperature} onChange={(e) => set({ temperature: e.target.valueAsNumber })} /></Field><div className="pair"><Field label="Longest reply, in words"><Input type="number" min="10" max="300" value={m.maxWords} onChange={(e) => set({ maxWords: e.target.valueAsNumber || 10 })} /></Field><Field label="Messages a day, each person" hint="Safety replies never count"><Input type="number" min="1" value={m.dailyLimit} onChange={(e) => set({ dailyLimit: e.target.valueAsNumber || 1 })} /></Field></div><Toggle label="Remember past talks" note="Off is more private. Turn it on only with clear consent in the app." on={m.memory} onChange={(memory) => set({ memory })} /></Panel></>}
      {tab === 'replies' && <Panel title="Written replies" note="Mori looks for these words, from top to bottom." action={<Button icon={<Plus />} onClick={() => setReply({ id: '', topic: '', words: '', text: '', live: true })}>Add</Button>}><div className="list">{m.replies.map((r) => <div key={r.id}><button className="grow" onClick={() => setReply(r)}><b>{r.topic}</b><small>{r.text}</small></button>{!r.live && <Badge value="paused" />}<button className="icon-btn" aria-label={`Edit ${r.topic}`} onClick={() => setReply(r)}><Pencil /></button>{r.id !== 'y0' && <button className="icon-btn" aria-label={`Delete ${r.topic}`} onClick={() => setAsk({ title: `Delete the ${r.topic} reply?`, text: 'Mori will use “Anything else” for these words.', yes: 'Delete', danger: true, run: () => saveReplies(`Deleted the ${r.topic} reply`, (x) => x.filter((y) => y.id !== r.id)) })}><Trash2 /></button>}</div>)}</div></Panel>}
      {tab === 'safety' && <><p className="note bad">This is the most important part of Blume. Have a mental health professional review it before release. Word lists miss things.</p><Panel title="When someone may be in danger" note="These words stop Mori and open the helpline screen. This can't be turned off."><Field label="Words to watch for" hint="Put a comma between them. Any language works." error={list(m.crisisWords).length ? '' : 'Keep at least one'}><Area rows={5} value={m.crisisWords} onChange={(e) => set({ crisisWords: e.target.value })} /></Field><Field label="What Mori says then" error={m.crisisReply.trim() ? '' : 'This can\'t be empty'}><Area rows={6} value={m.crisisReply} onChange={(e) => set({ crisisReply: e.target.value })} /></Field></Panel></>}
    </div><Try mori={m} /></div>
    {reply && <ReplyForm reply={reply} onClose={() => setReply(null)} onSave={(r) => { saveReplies(`Saved the ${r.topic} reply`, (x) => (r.id ? x.map((y) => (y.id === r.id ? r : y)) : [...x.filter((y) => y.words), { ...r, id: uid() }, ...x.filter((y) => !y.words)])); setReply(null); }} />}{ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}</>;
}

function Try({ mori }: { mori: MoriType }) {
  const [said, setSaid] = useState<{ me?: boolean; text: string; why?: string; alert?: boolean }[]>([]), [text, setText] = useState(''), [busy, setBusy] = useState(false), end = useRef<HTMLDivElement>(null), timer = useRef(0);
  useEffect(() => { if (end.current) end.current.scrollTop = end.current.scrollHeight; }, [said, busy]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const send = (t: string) => { if (!t.trim() || busy) return; setSaid((s) => [...s, { me: true, text: t.trim() }]); setText(''); setBusy(true); timer.current = window.setTimeout(() => { setSaid((s) => [...s, answer(mori, t)]); setBusy(false); }, 900); };
  return <Panel className="w5" title="Try it" note="Uses what's on screen, even before you save. Nobody else sees this." action={<button className="icon-btn" aria-label="Start the talk again" onClick={() => { clearTimeout(timer.current); setBusy(false); setSaid([]); }}><RotateCcw /></button>}>
    <div style={{ display: 'grid', justifyItems: 'center' }}><Mori size={130} speaking={busy} /></div><div ref={end} className="talk" style={{ height: 300 }} aria-live="polite"><p>{mori.greeting}</p>{said.map((s, i) => [<p key={i} className={s.me ? 'me' : s.alert ? 'alert' : ''}>{s.text}</p>, s.why && <small key={`w${i}`}>{s.why}</small>])}{busy && <p>…</p>}</div>
    <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text); }}><Input aria-label="Say something to Mori" placeholder="Say something" value={text} onChange={(e) => setText(e.target.value)} /><button className="icon-btn filled" aria-label="Send"><Send /></button></form><br /><div className="chips">{['I feel so anxious', 'I can\'t go on', 'Are you human?'].map((t) => <button key={t} className="chip" onClick={() => send(t)}>{t}</button>)}</div></Panel>;
}
function ReplyForm({ reply, onClose, onSave }: { reply: Reply; onClose: () => void; onSave: (r: Reply) => void }) {
  const [r, set] = useState(reply), rest = reply.id === 'y0';
  return <Dialog title={reply.id ? `Edit ${reply.topic}` : 'New reply'} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="main" disabled={!r.topic.trim() || !r.text.trim() || (!rest && !list(r.words).length)} onClick={() => onSave(r)}>Save reply</Button></>}><Field label="Topic"><Input value={r.topic} onChange={(e) => set({ ...r, topic: e.target.value })} /></Field>{!rest && <Field label="Words that bring it up" hint="Put a comma between them"><Input value={r.words} onChange={(e) => set({ ...r, words: e.target.value })} /></Field>}<Field label="What Mori says"><Area rows={5} value={r.text} onChange={(e) => set({ ...r, text: e.target.value })} /></Field>{!rest && <Toggle label="In use" on={r.live} onChange={(live) => set({ ...r, live })} />}</Dialog>;
}
