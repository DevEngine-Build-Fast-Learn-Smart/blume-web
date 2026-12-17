import { Ban, Bell, Download, Gift, KeyRound, Mail, Pause, Plus, ShieldAlert, Trash2, Undo2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { User } from '../../data/types';
import { download, toCsv } from '../../lib/files';
import { ago, date, DAY, isEmail, money, num, plural } from '../../lib/format';
import { act, toast, uid, useDb } from '../../store';
import { Badge, Button, Confirm, Dialog, Field, Input, Menu, PageHead, Panel, Person, SearchBox, Segments, Select, Table, type Action, type Ask } from '../ui';

export default function Users() {
  const db = useDb(), [params, setParams] = useSearchParams();
  const [q, setQ] = useState(''), [status, setStatus] = useState('all'), [plan, setPlan] = useState('all'), [platform, setPlatform] = useState('all');
  const [pick, setPick] = useState<string[]>([]), [ask, setAsk] = useState<Ask | null>(null), [adding, setAdding] = useState(false), [writing, setWriting] = useState<string[] | null>(null);
  const planName = (id: string) => db.plans.find((p) => p.id === id)?.name.replace('Blume ', '') ?? 'Removed plan';
  const rows = useMemo(() => db.users.filter((u) => (status === 'all' || u.status === status) && (plan === 'all' || u.planId === plan) && (platform === 'all' || u.platform === platform) && `${u.name} ${u.email} ${u.country} ${u.id}`.toLowerCase().includes(q.trim().toLowerCase())), [db.users, q, status, plan, platform]);
  const opened = db.users.find((u) => u.id === params.get('open'));
  const show = (id?: string) => setParams(id ? { open: id } : {}, { replace: true });
  const each = (ids: string[], what: string, change: (u: User) => void) => { act(what, 'Users', (d) => d.users.forEach((u) => { if (ids.includes(u.id)) change(u); })); setPick([]); };
  const who = (ids: string[]) => (ids.length === 1 ? db.users.find((u) => u.id === ids[0])!.name : plural(ids.length, 'person', 'people'));

  const suspend = (ids: string[]) => setAsk({ title: `Suspend ${who(ids)}?`, text: 'They won\'t be able to sign in for 7 days. Helplines stay open to them.', yes: 'Suspend for 7 days', input: { label: 'Why? They will see this.', needed: true }, run: (reason) => each(ids, `Suspended ${who(ids)}`, (u) => Object.assign(u, { status: 'suspended', reason, until: Date.now() + 7 * DAY })) });
  const ban = (ids: string[]) => setAsk({ title: `Ban ${who(ids)}?`, text: 'The account closes until someone on the team opens it again. Helplines stay open to them.', yes: 'Ban', danger: true, input: { label: 'Why? They will see this.', needed: true }, run: (reason) => each(ids, `Banned ${who(ids)}`, (u) => Object.assign(u, { status: 'banned', reason, until: undefined })) });
  const restore = (ids: string[]) => each(ids, `Opened ${who(ids)}'s account again`, (u) => Object.assign(u, { status: 'active', reason: undefined, until: undefined }));
  const remove = (ids: string[]) => setAsk({ title: `Delete ${who(ids)}?`, text: 'The account and its payments history here are removed for good.', yes: 'Delete', danger: true, type: ids.length > 1 ? 'delete' : undefined, run: () => { show(); act(`Deleted ${who(ids)}`, 'Users', (d) => { d.users = d.users.filter((u) => !ids.includes(u.id)); d.payments = d.payments.filter((p) => !ids.includes(p.userId)); d.tickets = d.tickets.filter((t) => !ids.includes(t.userId)); }); setPick([]); } });
  const gift = (u: User) => act(`Gave ${u.name} a free month of Plus`, 'Users', (d) => { const x = d.users.find((y) => y.id === u.id)!; Object.assign(x, { planId: 'plus', subStatus: 'active', renews: Math.max(x.renews ?? 0, Date.now()) + 30 * DAY }); });
  const warn = (u: User) => setAsk({ title: `Warn ${u.name}`, text: 'A warning shows once, the next time they open Blume. Keep it kind and clear.', yes: 'Send warning', input: { label: 'Message', needed: true }, run: (text) => each([u.id], `Warned ${u.name}`, (x) => x.warnings.unshift({ at: Date.now(), text })) });
  const reset = (u: User) => setAsk({ title: 'Send a new password link?', text: `${u.name} will get an email at ${u.email}. This preview only records it.`, yes: 'Send link', run: () => act(`Sent ${u.name} a password link`, 'Users', () => {}, { undo: false }) });
  const csv = (list: User[]) => { download('blume-users.csv', toCsv(list.map((u) => ({ id: u.id, name: u.name, email: u.email, status: u.status, plan: planName(u.planId), platform: u.platform, country: u.country, joined: date(u.joined), last_seen: date(u.lastSeen) })))); toast(`Saved ${plural(list.length, 'person', 'people')} to a file`); };
  const actions = (u: User): (Action | false)[] => [
    !!u.email && { label: 'Send a message', icon: <Mail />, run: () => setWriting([u.id]) }, { label: 'Give a free month', icon: <Gift />, run: () => gift(u) }, u.signIn === 'Email' && { label: 'Send password link', icon: <KeyRound />, run: () => reset(u) }, { label: 'Warn', icon: <ShieldAlert />, run: () => warn(u) },
    u.status !== 'active' && { label: 'Open the account again', icon: <Undo2 />, run: () => restore([u.id]) }, u.status === 'active' && { label: 'Suspend', icon: <Pause />, run: () => suspend([u.id]) }, u.status !== 'banned' && { label: 'Ban', icon: <Ban />, danger: true, run: () => ban([u.id]) }, { label: 'Delete account', icon: <Trash2 />, danger: true, run: () => remove([u.id]) },
  ];
  return (
    <>
      <PageHead title="Users" note="You can look after accounts here. Nobody's reflections, moods or chats are shown, on purpose."><Button icon={<Download />} onClick={() => csv(rows)}>Export</Button><Button kind="main" icon={<Plus />} onClick={() => setAdding(true)}>Add a person</Button></PageHead>
      <Panel>
        <div className="filters"><SearchBox value={q} onChange={setQ} placeholder="Name, email, country or ID" />
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">Any status</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="banned">Banned</option></Select>
          <Select aria-label="Plan" value={plan} onChange={(e) => setPlan(e.target.value)}><option value="all">Any plan</option>{db.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
          <Select aria-label="Phone" value={platform} onChange={(e) => setPlatform(e.target.value)}><option value="all">Any phone</option><option>Android</option><option>iOS</option></Select></div>
        {pick.length > 0 && <div className="bulk"><b>{pick.length} selected</b><Button icon={<Bell />} onClick={() => setWriting(pick)}>Message</Button><Button icon={<Pause />} onClick={() => suspend(pick)}>Suspend</Button><Button icon={<Undo2 />} onClick={() => restore(pick)}>Open again</Button><Button icon={<Download />} onClick={() => csv(db.users.filter((u) => pick.includes(u.id)))}>Export</Button><Button kind="danger" icon={<Trash2 />} onClick={() => remove(pick)}>Delete</Button><Button kind="plain" onClick={() => setPick([])}>Clear</Button></div>}
        <Table rows={rows} first={['seen', -1]} pick={pick} setPick={setPick} onOpen={(u) => show(u.id)} empty="Nobody matches that. Try fewer filters." columns={[
          { key: 'name', name: 'Person', sort: (u) => u.name, cell: (u) => <Person name={u.name} sub={u.email || 'Guest'} avatar={u.avatar} onClick={() => show(u.id)} /> },
          { key: 'status', name: 'Status', sort: (u) => u.status, cell: (u) => <Badge value={u.status} /> },
          { key: 'plan', name: 'Plan', sort: (u) => u.planId, small: true, cell: (u) => planName(u.planId) },
          { key: 'country', name: 'Country', sort: (u) => u.country, small: true, cell: (u) => u.country },
          { key: 'phone', name: 'Phone', sort: (u) => u.platform + u.version, small: true, cell: (u) => <>{u.platform} <small>{u.version}</small></> },
          { key: 'joined', name: 'Joined', sort: (u) => u.joined, small: true, cell: (u) => date(u.joined) },
          { key: 'seen', name: 'Last seen', sort: (u) => u.lastSeen, small: true, cell: (u) => ago(u.lastSeen) },
          { key: 'more', name: '', right: true, cell: (u) => <Menu label={`Actions for ${u.name}`} items={actions(u)} /> },
        ]} />
      </Panel>
      {opened && <Profile user={opened} planName={planName} onClose={() => show()} actions={actions(opened)} />}
      {adding && <Add onClose={() => setAdding(false)} />}
      {writing && <Message ids={writing} who={who(writing)} onClose={() => { setWriting(null); setPick([]); }} />}
      {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
    </>
  );
}

function Profile({ user: u, planName, onClose, actions }: { user: User; planName: (id: string) => string; onClose: () => void; actions: (Action | false)[] }) {
  const db = useDb(), [tab, setTab] = useState<'about' | 'plan' | 'notes'>('about'), [note, setNote] = useState('');
  const paid = db.payments.filter((p) => p.userId === u.id);
  const edit = (what: string, change: (x: User) => void) => act(what, 'Users', (d) => change(d.users.find((x) => x.id === u.id)!));
  return (
    <Dialog side title={u.name} onClose={onClose}>
      <div className="row"><Person name={u.email || 'Came in as a guest'} sub={`ID ${u.id}`} avatar={u.avatar} /><Badge value={u.status} /><Menu items={actions} label={`Actions for ${u.name}`} /></div>
      {u.status !== 'active' && <p className="note warn">{u.reason || 'No reason was written.'}{u.until && ` Opens again ${date(u.until)}.`}</p>}
      <Segments label="Section" value={tab} onChange={setTab} options={[['about', 'About'], ['plan', 'Plan and payments'], ['notes', 'Team notes']]} />
      {tab === 'about' && <><dl className="facts">{[['Joined', date(u.joined)], ['Last seen', ago(u.lastSeen)], ['Signs in with', u.signIn], ['Phone', `${u.platform}, app ${u.version}`], ['Country', u.country], ['Times opened', num(u.sessions)]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <h3>Change their details</h3>
        <form key={u.name + u.email} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), name = String(f.get('name')).trim(), email = String(f.get('email')).trim(); if (!name) return toast('A name is needed.', { bad: true }); if (email && !isEmail(email)) return toast('That email doesn\'t look complete.', { bad: true }); edit(`Updated ${name}'s details`, (x) => Object.assign(x, { name, email })); }}><div className="pair"><Field label="Name"><Input name="name" defaultValue={u.name} /></Field><Field label="Email"><Input name="email" type="email" defaultValue={u.email} /></Field></div><br /><Button type="submit">Save details</Button></form>
        <p className="note">Reflections, moods and chats are private. The admin can't open them, and shouldn't be able to when there's a server either.</p></>}
      {tab === 'plan' && <><dl className="facts"><div><dt>Plan</dt><dd>{planName(u.planId)} <Badge value={u.subStatus} /></dd></div><div><dt>{u.subStatus === 'cancelled' ? 'Ends' : 'Renews'}</dt><dd>{u.renews ? date(u.renews) : 'Never'}</dd></div></dl>
        <Field label="Move to another plan" hint="Changes what they can open in the app. The store keeps handling the money."><Select value={u.planId} onChange={(e) => { const id = e.target.value; edit(`Moved ${u.name} to ${planName(id)}`, (x) => Object.assign(x, { planId: id, subStatus: id === 'free' ? 'none' : 'active', renews: id === 'free' ? null : Date.now() + 30 * DAY })); }}>{db.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
        <h3>Payments</h3><div className="list">{paid.map((p) => <div key={p.id}><span className="grow"><b>{money(p.amount)}</b><small>{date(p.at)}, {p.store}</small></span><Badge value={p.status} /></div>)}{!paid.length && <p>No payments yet.</p>}</div></>}
      {tab === 'notes' && <><form onSubmit={(e) => { e.preventDefault(); if (note.trim()) { edit(`Added a note about ${u.name}`, (x) => x.notes.unshift({ at: Date.now(), text: note.trim() })); setNote(''); } }}><br /><Field label="New note" hint="Only the team sees this."><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field><br /><Button type="submit" disabled={!note.trim()}>Add note</Button></form>
        <div className="list">{[...u.notes.map((n) => ({ ...n, kind: 'Note' })), ...u.warnings.map((n) => ({ ...n, kind: 'Warning' }))].sort((a, b) => b.at - a.at).map((n) => <div key={n.at + n.text}><span className="grow"><b>{n.text}</b><small>{n.kind}, {ago(n.at)}</small></span></div>)}</div></>}
    </Dialog>
  );
}

function Add({ onClose }: { onClose: () => void }) {
  const db = useDb(), [f, set] = useState({ name: '', email: '', planId: 'free' }), [tried, setTried] = useState(false);
  const taken = db.users.some((u) => u.email.toLowerCase() === f.email.trim().toLowerCase() && u.email), bad = { name: !f.name.trim() && 'A name is needed', email: !isEmail(f.email) ? 'That email doesn\'t look complete' : taken && 'Someone already uses that email' };
  return <Dialog title="Add a person" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="main" onClick={() => {
    setTried(true); if (bad.name || bad.email) return;
    act(`Added ${f.name.trim()}`, 'Users', (d) => d.users.unshift({ id: `u${uid()}`, name: f.name.trim(), email: f.email.trim(), avatar: 'content', status: 'active', planId: f.planId, billing: 'month', subStatus: f.planId === 'free' ? 'none' : 'active', renews: f.planId === 'free' ? null : Date.now() + 30 * DAY, platform: 'Android', version: '1.0.4', country: 'Not set', signIn: 'Email', joined: Date.now(), lastSeen: Date.now(), sessions: 0, warnings: [], notes: [] }));
    onClose();
  }}>Add</Button></>}>
    <Field label="Name" error={tried && bad.name ? bad.name : ''}><Input autoFocus value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} /></Field><Field label="Email" error={tried && bad.email ? bad.email : ''}><Input type="email" value={f.email} onChange={(e) => set({ ...f, email: e.target.value })} /></Field>
    <Field label="Plan"><Select value={f.planId} onChange={(e) => set({ ...f, planId: e.target.value })}>{db.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field></Dialog>;
}

function Message({ ids, who, onClose }: { ids: string[]; who: string; onClose: () => void }) {
  const [title, setTitle] = useState(''), [body, setBody] = useState(''), [channel, setChannel] = useState<'Push' | 'In-app' | 'Email'>('In-app');
  return <Dialog title={`Message ${who}`} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button kind="main" disabled={!title.trim() || !body.trim()} onClick={() => { act(`Messaged ${who}`, 'Users', (d) => d.notices.unshift({ id: uid(), title: title.trim(), body: body.trim(), audience: who, channel, link: 'Home', status: 'sent', at: Date.now(), reach: ids.length, opened: 0 })); onClose(); }}>Send</Button></>}>
    <Segments label="How to send" value={channel} onChange={setChannel} options={['In-app', 'Push', 'Email']} /><br /><br /><Field label="Title"><Input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} /></Field><Field label="Message"><textarea rows={4} maxLength={300} value={body} onChange={(e) => setBody(e.target.value)} /></Field><p className="note">This is a preview: it's recorded, but nothing leaves this browser.</p></Dialog>;
}
