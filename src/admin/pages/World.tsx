import { ArrowDown, ArrowUp, Check, Copy, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ago, num, plural } from '../../lib/format';
import { FEATURES, GAMES, SEASONS, hour, type GameId, type MoriLetter, type Season, type WorldConfig } from '../../data/world';
import { Ghost } from '../../shared/art';
import { act, toast, uid, useDb } from '../../store';
import { Area, Badge, Button, Confirm, Dialog, Field, Input, PageHead, Panel, Segments, Select, Stat, Toggle, type Ask } from '../ui';

type Tab = 'features' | 'lanterns' | 'letters' | 'games' | 'garden' | 'app';
const AREA = 'World and play';
/** Every change here is one saved step, with undo, exactly like the rest of the admin. */
const change = (what: string, f: (w: WorldConfig) => void) => act(what, AREA, (d) => f(d.world));
const minutes = (seconds: number) => (seconds >= 3600 ? `${num(Math.round(seconds / 3600))} h` : `${num(Math.round(seconds / 60))} min`);

export default function World() {
  const [params, setParams] = useSearchParams(), tab = (params.get('tab') as Tab) || 'features';
  const db = useDb(), ideas = db.phraseIdeas.filter((i) => i.status === 'new').length;
  return <><PageHead title="World and play" note="The lantern sky, the living garden, the comfort jar, letters, the night corner and the games. Switch any of them off, change their words, and decide which games need Plus." />
    <Segments label="Section" value={tab} onChange={(t) => setParams(t === 'features' ? {} : { tab: t })} options={[['features', 'Features'], ['lanterns', ideas ? `Lanterns (${ideas})` : 'Lanterns'], ['letters', 'Mori letters'], ['games', 'Games'], ['garden', 'Garden and night'], ['app', 'For the app']]} />
    <br />
    {tab === 'features' && <Features />}{tab === 'lanterns' && <Lanterns />}{tab === 'letters' && <Letters />}
    {tab === 'games' && <Games />}{tab === 'garden' && <Garden />}{tab === 'app' && <ForApp />}
  </>;
}

function Features() {
  const db = useDb(), w = db.world, t = db.worldTotals;
  return <>
    <div className="stats"><Stat label="Lanterns lit" value={num(t.lanterns_lit ?? 0)} note="Everyone, all time" /><Stat label="Good moments kept" value={num(t.jar_notes ?? 0)} note="Only the number leaves the phone" /><Stat label="Night corner visits" value={num(t.night_visits ?? 0)} /><Stat label="Hands held" value={num(t.hands ?? 0)} note="Longer than 10 seconds" /></div>
    <div className="cols">
      <Panel className="w7" title="What people see" note="Off hides it everywhere in the app at the next start. Nobody loses anything they made: it comes back when you switch it on.">
        {FEATURES.map(([key, name, about]) => <Toggle key={key} label={name} note={about} on={w.features[key]} onChange={(v) => change(`${name}: ${v ? 'on' : 'off'}`, (x) => { x.features[key] = v; })} />)}
      </Panel>
      <div className="w5 stack">
        <Panel title="Kept private on purpose"><p>The jar, letters to the future and worry bubbles never leave the phone. The admin only ever gets totals, like the numbers above. A real backend must keep it that way.</p></Panel>
        <Panel title="Where these show"><div className="list">
          <div><Ghost id="hopeful" size={38} /><span className="grow"><b>Home, “Your little world”</b><small>Lantern sky, comfort jar, letters, play, hold my hand</small></span></div>
          <div><Ghost id="calm" size={38} /><span className="grow"><b>Home at night</b><small>“Can't sleep?” between {hour(w.nightCorner.fromHour)} and {hour(w.nightCorner.toHour)}</small></span></div>
          <div><Ghost id="content" size={38} /><span className="grow"><b>Calm tab, “Play”</b><small>The games that are switched on</small></span></div>
          <div><Ghost id="loved" size={38} /><span className="grow"><b>Garden</b><small>Sky, weather, seasons, visitors and the mailbox</small></span></div>
        </div></Panel>
      </div>
    </div>
  </>;
}

function Lanterns() {
  const db = useDb(), w = db.world, [edit, setEdit] = useState<{ i: number; text: string } | null>(null), [ask, setAsk] = useState<Ask | null>(null);
  const move = (i: number, by: number) => change('Moved a lantern phrase', (x) => { const p = x.lanterns.phrases; [p[i], p[i + by]] = [p[i + by], p[i]]; });
  const fresh = db.phraseIdeas.filter((i) => i.status === 'new');
  const decide = (id: string, yes: boolean) => act(yes ? 'Added a suggested phrase to the lanterns' : 'Declined a suggested phrase', AREA, (d) => {
    const idea = d.phraseIdeas.find((i) => i.id === id)!; idea.status = yes ? 'approved' : 'declined';
    if (yes && !d.world.lanterns.phrases.includes(idea.text)) d.world.lanterns.phrases.push(idea.text);
  });
  return <div className="cols">
    <Panel className="w7" title="What a lantern can say" note="People pick one of these. There is no free typing, so nothing unkind can reach someone else's sky." action={<Button icon={<Plus />} onClick={() => setEdit({ i: -1, text: '' })}>Add</Button>}>
      <div className="list">{w.lanterns.phrases.map((p, i) => <div key={p}>
        <span className="grow"><b>{p}</b></span>
        <button className="icon-btn" disabled={!i} aria-label={`Move “${p}” up`} onClick={() => move(i, -1)}><ArrowUp /></button>
        <button className="icon-btn" disabled={i === w.lanterns.phrases.length - 1} aria-label={`Move “${p}” down`} onClick={() => move(i, 1)}><ArrowDown /></button>
        <button className="icon-btn" aria-label={`Edit “${p}”`} onClick={() => setEdit({ i, text: p })}><Pencil /></button>
        <button className="icon-btn" disabled={w.lanterns.phrases.length <= 3} aria-label={`Remove “${p}”`} onClick={() => setAsk({ title: 'Remove this phrase?', text: `“${p}” won't be offered any more. Lanterns already lit tonight keep it.`, yes: 'Remove', danger: true, run: () => change('Removed a lantern phrase', (x) => { x.lanterns.phrases.splice(i, 1); }) })}><Trash2 /></button>
      </div>)}</div>
      {w.lanterns.phrases.length <= 3 && <p className="note">Keep at least three, so there is always a choice.</p>}
    </Panel>
    <div className="w5 stack">
      <Panel title="The sky"><Toggle label="Show how many lit one tonight" note="“1,284 people lit a lantern tonight. You're not alone.”" on={w.lanterns.showCount} onChange={(v) => change(`Lantern count ${v ? 'shown' : 'hidden'}`, (x) => { x.lanterns.showCount = v; })} />
        <div className="stats" style={{ marginTop: 18, marginBottom: 0 }}><Stat label="Lit" value={num(db.worldTotals.lanterns_lit ?? 0)} /><Stat label="Caught by others" value={num(db.worldTotals.lanterns_caught ?? 0)} /></div></Panel>
      <Panel title="Suggested by people" note="Ideas sent from the app for new phrases. Read each one with care.">
        {fresh.length ? <div className="list">{fresh.map((i) => <div key={i.id}><span className="grow"><b>{i.text}</b><small>{ago(i.at)}</small></span>
          <button className="icon-btn" aria-label={`Add “${i.text}”`} onClick={() => decide(i.id, true)}><Check /></button>
          <button className="icon-btn" aria-label={`Decline “${i.text}”`} onClick={() => decide(i.id, false)}><X /></button></div>)}</div>
          : <p>Nothing waiting.</p>}
      </Panel>
    </div>
    {edit && <PhraseForm start={edit.text} onClose={() => setEdit(null)} onSave={(text) => {
      if (w.lanterns.phrases.some((p, j) => j !== edit.i && p.toLowerCase() === text.toLowerCase())) return toast('That phrase is already there.', { bad: true });
      change(edit.i < 0 ? 'Added a lantern phrase' : 'Changed a lantern phrase', (x) => { if (edit.i < 0) x.lanterns.phrases.push(text); else x.lanterns.phrases[edit.i] = text; });
      setEdit(null);
    }} />}
    {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
  </div>;
}

function PhraseForm({ start, onClose, onSave }: { start: string; onClose: () => void; onSave: (text: string) => void }) {
  const [text, setText] = useState(start), clean = text.trim();
  return <Dialog title={start ? 'Edit phrase' : 'New phrase'} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="main" disabled={!clean || clean.length > 70} onClick={() => onSave(clean)}>Save</Button></>}>
    <Field label="Phrase" hint={`${clean.length} of 70. Short, kind, and true for anyone who reads it.`} error={clean.length > 70 ? 'A little shorter, so it fits on a lantern' : ''}><Input autoFocus value={text} onChange={(e) => setText(e.target.value)} /></Field>
  </Dialog>;
}

function Letters() {
  const db = useDb(), letters = [...db.world.moriLetters].sort((a, b) => a.afterDays - b.afterDays), [open, setOpen] = useState<MoriLetter | null>(null), [ask, setAsk] = useState<Ask | null>(null);
  return <div className="cols">
    <Panel className="w7" title="Letters from Mori" note="Each one arrives in the garden mailbox after that many days together." action={<Button icon={<Plus />} onClick={() => setOpen({ id: '', afterDays: (letters.at(-1)?.afterDays ?? 0) + 7, title: '', body: '' })}>Write one</Button>}>
      <div className="list">{letters.map((l) => <div key={l.id}>
        <Ghost id="loved" size={38} />
        <button className="grow" onClick={() => setOpen(l)}><b>{l.title}</b><small>After {plural(l.afterDays, 'day')} · {l.body.slice(0, 90)}{l.body.length > 90 ? '…' : ''}</small></button>
        <button className="icon-btn" aria-label={`Edit ${l.title}`} onClick={() => setOpen(l)}><Pencil /></button>
        <button className="icon-btn" aria-label={`Delete ${l.title}`} onClick={() => setAsk({ title: `Delete “${l.title}”?`, text: 'People who already read it keep it. Nobody else will get it.', yes: 'Delete', danger: true, run: () => change(`Deleted the letter “${l.title}”`, (x) => { x.moriLetters = x.moriLetters.filter((y) => y.id !== l.id); }) })}><Trash2 /></button>
      </div>)}</div>
    </Panel>
    <Panel className="w5" title="Read" note="Letters opened, all time."><div className="stats" style={{ marginBottom: 0 }}><Stat label="Mori letters read" value={num(db.worldTotals.letters_read ?? 0)} /><Stat label="Letters to the future" value={num(db.worldTotals.future_letters ?? 0)} note="Written. Never read by us." /></div></Panel>
    {open && <LetterForm letter={open} taken={letters.filter((l) => l.id !== open.id).map((l) => l.afterDays)} onClose={() => setOpen(null)} onSave={(l) => { change(`Saved the letter “${l.title}”`, (x) => { const i = x.moriLetters.findIndex((y) => y.id === l.id); if (i < 0) x.moriLetters.push({ ...l, id: uid() }); else x.moriLetters[i] = l; }); setOpen(null); }} />}
    {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
  </div>;
}

function LetterForm({ letter, taken, onClose, onSave }: { letter: MoriLetter; taken: number[]; onClose: () => void; onSave: (l: MoriLetter) => void }) {
  const [l, set] = useState(letter), clash = taken.includes(l.afterDays);
  return <Dialog wide title={letter.id ? `Edit “${letter.title}”` : 'A new letter from Mori'} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="main" disabled={!l.title.trim() || !l.body.trim() || l.afterDays < 1 || clash} onClick={() => onSave({ ...l, title: l.title.trim(), body: l.body.trim() })}>Save letter</Button></>}>
    <div className="pair"><Field label="Title"><Input value={l.title} onChange={(e) => set({ ...l, title: e.target.value })} /></Field>
      <Field label="Arrives after how many days" error={clash ? 'Another letter arrives that day' : ''}><Input type="number" min="1" max="3650" value={l.afterDays} onChange={(e) => set({ ...l, afterDays: e.target.valueAsNumber || 1 })} /></Field></div>
    <Field label="The letter" hint="Write as Mori: warm, short, never pushy. Sign it “Mori”."><Area rows={9} value={l.body} onChange={(e) => set({ ...l, body: e.target.value })} /></Field>
  </Dialog>;
}

function Games() {
  const db = useDb(), w = db.world, t = db.worldTotals;
  const set = (id: GameId, f: (g: { on: boolean; plusOnly: boolean }) => void, what: string) => change(what, (x) => { const g = x.games.find((y) => y.id === id); if (g) f(g); else { const n = { id, on: true, plusOnly: false }; f(n); x.games.push(n); } });
  return <>
    {!w.features.play && <><p className="note warn">Play is switched off in Features, so no game shows in the app right now.</p><br /></>}
    <div className="cols">
      <div className="w8 stack">{(Object.keys(GAMES) as GameId[]).map((id) => {
        const info = GAMES[id], g = w.games.find((x) => x.id === id) ?? { id, on: true, plusOnly: false };
        return <Panel key={id}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}><Ghost id={info.mood} size={54} /><div style={{ flex: 1 }}><h2 style={{ fontSize: 17, fontWeight: 600 }}>{info.title} {g.plusOnly && <Badge value="Plus" />} {!g.on && <Badge value="paused" />}</h2><p style={{ color: 'var(--muted)', fontSize: 14 }}>{info.about}</p></div></div>
          <div className="pair" style={{ marginTop: 14 }}>
            <Toggle label="In the app" on={g.on} onChange={(v) => set(id, (x) => { x.on = v; }, `${info.title}: ${v ? 'on' : 'off'}`)} />
            <Toggle label="Plus only" note="Free people see a Plus tag and can still try it" on={g.plusOnly} onChange={(v) => set(id, (x) => { x.plusOnly = v; }, `${info.title}: ${v ? 'Plus only' : 'free for everyone'}`)} />
          </div>
          <p style={{ marginTop: 12, color: 'var(--muted)', fontSize: 14 }}>{[...info.counts.map(([k, n]) => `${n}: ${num(t[k] ?? 0)}`), `Played: ${minutes(t[`play_${id}`] ?? 0)}`].join(' · ')}</p>
        </Panel>;
      })}</div>
      <div className="w4 stack">
        <Panel title="Gentle break" note="After this long in one game, Mori softly suggests a rest. Nothing stops.">
          <Field label={w.play.breakMinutes ? `After ${w.play.breakMinutes} minutes` : 'Never'}><input type="range" min="0" max="60" step="5" value={w.play.breakMinutes} onChange={(e) => change(`Break reminder: ${e.target.valueAsNumber ? `${e.target.valueAsNumber} min` : 'off'}`, (x) => { x.play.breakMinutes = e.target.valueAsNumber; })} /></Field>
        </Panel>
        <Panel title="No scores, on purpose"><p>None of the games have points, levels, timers or losing. Please keep it that way when adding new ones: they are for calming down, not for winning.</p></Panel>
      </div>
    </div>
  </>;
}

function Garden() {
  const w = useDb().world, g = w.garden, n = w.nightCorner, live = w.features.livingGarden;
  const hours = Array.from({ length: 24 }, (_, h) => h);
  return <div className="cols">
    <Panel className="w6" title="Living garden" note={live ? 'The sky, land and weather fill the whole garden screen. Each month shows its own season; rain from today\'s mood only falls on this month.' : 'Switched off in Features: the garden stays a still night.'}>
      <Toggle label="Sky follows the time of day" note="Dawn, day, dusk and night, from the phone's own clock" on={g.timeOfDay} onChange={(v) => change(`Garden time of day ${v ? 'on' : 'off'}`, (x) => { x.garden.timeOfDay = v; })} />
      <Toggle label="Weather follows their mood" note="A soft rain on a heavy day: “It helps things grow.”" on={g.weather} onChange={(v) => change(`Garden weather ${v ? 'on' : 'off'}`, (x) => { x.garden.weather = v; })} />
      <Toggle label="Visitors" note="Butterflies by day" on={g.visitors} onChange={(v) => change(`Garden visitors ${v ? 'on' : 'off'}`, (x) => { x.garden.visitors = v; })} />
      <Toggle label="Nature sounds" note="Birds, crickets, wind or rain to match the season, only while the garden is open. People can still mute it." on={g.sounds ?? true} onChange={(v) => change(`Garden sounds ${v ? 'on' : 'off'}`, (x) => { x.garden.sounds = v; })} />
      <br /><Field label="Season" hint="By the calendar uses the northern months. Pick one to show it to everyone, for a holiday."><Select value={g.season} onChange={(e) => change(`Garden season: ${SEASONS.find(([s]) => s === e.target.value)![1]}`, (x) => { x.garden.season = e.target.value as Season; })}>{SEASONS.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</Select></Field>
    </Panel>
    <Panel className="w6" title="Night hours" note="When Home offers the “Can't sleep?” corner. It can run past midnight.">
      <div className="pair">
        <Field label="From"><Select value={n.fromHour} onChange={(e) => change(`Night corner from ${hour(+e.target.value)}`, (x) => { x.nightCorner.fromHour = +e.target.value; })}>{hours.map((h) => <option key={h} value={h}>{hour(h)}</option>)}</Select></Field>
        <Field label="Until" error={n.fromHour === n.toHour ? 'Pick two different hours' : ''}><Select value={n.toHour} onChange={(e) => change(`Night corner until ${hour(+e.target.value)}`, (x) => { x.nightCorner.toHour = +e.target.value; })}>{hours.map((h) => <option key={h} value={h}>{hour(h)}</option>)}</Select></Field>
      </div>
      {!w.features.nightCorner && <p className="note warn" style={{ marginTop: 14 }}>The night corner is switched off in Features.</p>}
    </Panel>
  </div>;
}

function ForApp() {
  const w = useDb().world, json = JSON.stringify(w, null, 2);
  return <Panel title="What the app reads" note="The app loads exactly this. A backend only needs to send it from one address, for example GET /v1/world." action={<Button icon={<Copy />} onClick={() => navigator.clipboard.writeText(json).then(() => toast('Copied'), () => toast('This browser wouldn\'t copy.', { bad: true }))}>Copy</Button>}>
    <pre style={{ maxHeight: '60vh', overflow: 'auto', background: 'var(--soft)', padding: 16, borderRadius: 14, fontSize: 13 }}>{json}</pre>
  </Panel>;
}
