import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Deletion, Ticket } from '../../data/types';
import { ago, date, DAY, plural } from '../../lib/format';
import { act, useDb } from '../../store';
import { Area, Badge, Button, Confirm, Dialog, Field, Menu, PageHead, Panel, Person, Segments, Select, Table, type Ask } from '../ui';

const quick = ['Thank you for telling us. We\'re looking into it now.', 'That should be fixed. Could you close the app fully and open it again?', 'I\'m glad you reached out. If things feel heavy right now, the heart button on Home opens helplines near you. Please use it.'];

export default function Support() {
  const db = useDb(), [params, setParams] = useSearchParams(), tab = params.get('tab') === 'deletions' ? 'deletions' : 'tickets', [state, setState] = useState('all'), [ask, setAsk] = useState<Ask | null>(null);
  const open = db.tickets.find((t) => t.id === params.get('open')), user = (id: string) => db.users.find((u) => u.id === id);
  const mark = (d: Deletion, status: Deletion['status'], what: string) => act(what, 'Support', (x) => {
    x.deletions.find((y) => y.id === d.id)!.status = status;
    if (status !== 'done' || d.scope !== 'Everything') return;
    const ids = x.users.filter((u) => u.email && u.email.toLowerCase() === d.email.toLowerCase()).map((u) => u.id);
    x.users = x.users.filter((u) => !ids.includes(u.id)); x.tickets = x.tickets.filter((t) => !ids.includes(t.userId));
  });
  return (
    <>
      <PageHead title="Support" note="Answer safety messages first. They're marked urgent." />
      <div className="tabs"><Segments label="Section" value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} options={[['tickets', `Messages (${db.tickets.filter((t) => t.status === 'open').length} open)`], ['deletions', `Data deletion (${db.deletions.filter((d) => d.status === 'new').length} new)`]]} /></div>
      {tab === 'tickets' ? <Panel><div className="filters"><Select aria-label="State" value={state} onChange={(e) => setState(e.target.value)}><option value="all">Every message</option><option value="open">Open</option><option value="waiting">Waiting for reply</option><option value="closed">Closed</option></Select></div>
        <Table<Ticket> rows={db.tickets.filter((t) => state === 'all' || t.status === state)} onOpen={(t) => setParams({ open: t.id }, { replace: true })} empty="No messages here." first={['at', -1]} columns={[
          { key: 'subject', name: 'Message', cell: (t) => <button className="person" onClick={() => setParams({ open: t.id }, { replace: true })}><span><b>{t.subject}</b><small>{user(t.userId)?.name ?? 'Deleted person'}</small></span></button> }, { key: 'kind', name: 'About', small: true, sort: (t) => t.kind, cell: (t) => t.kind }, { key: 'state', name: 'State', sort: (t) => t.status, cell: (t) => <span className="row"><Badge value={t.status} />{t.priority === 'high' && t.status !== 'closed' && <Badge value="high" />}</span> }, { key: 'at', name: 'When', small: true, sort: (t) => t.at, cell: (t) => ago(t.at) },
        ]} /></Panel>
        : <Panel note="Requests from the public data deletion page arrive here." title="Requests"><Table<Deletion> rows={db.deletions} empty="No requests." first={['due', 1]} columns={[
          { key: 'email', name: 'From', sort: (d) => d.email, cell: (d) => <span className="person"><span><b>{d.email}</b><small>{d.reason || 'No reason given'}</small></span></span> }, { key: 'scope', name: 'Delete', small: true, cell: (d) => d.scope }, { key: 'state', name: 'State', sort: (d) => d.status, cell: (d) => <Badge value={d.status} /> },
          { key: 'due', name: 'Due', small: true, sort: (d) => d.due, cell: (d) => (['done', 'rejected'].includes(d.status) ? date(d.due) : d.due < Date.now() ? <b>Late</b> : `In ${plural(Math.ceil((d.due - Date.now()) / DAY), 'day')}`) },
          { key: 'more', name: '', right: true, cell: (d) => !['done', 'rejected'].includes(d.status) && <Menu label={`Actions for ${d.email}`} items={[d.status === 'new' && { label: 'Start working on it', run: () => mark(d, 'working', `Started the request from ${d.email}`) }, { label: 'Finish the deletion', icon: <Check />, run: () => setAsk({ title: 'Finish this deletion?', text: d.scope === 'Everything' ? `If ${d.email} has an account, it is removed now.` : `This marks “${d.scope.toLowerCase()}” as removed for ${d.email}.`, yes: 'Delete and finish', danger: true, run: () => mark(d, 'done', `Finished the request from ${d.email}`) }) }, { label: 'Turn it down', icon: <X />, danger: true, run: () => setAsk({ title: 'Turn this down?', text: 'Only do this if the email isn\'t theirs, or the request is a copy.', yes: 'Turn down', danger: true, run: () => mark(d, 'rejected', `Turned down the request from ${d.email}`) }) }]} /> },
        ]} /></Panel>}
      {open && <Conversation key={open.id} ticket={open} onClose={() => setParams({}, { replace: true })} />}{ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
    </>
  );
}

function Conversation({ ticket: t, onClose }: { ticket: Ticket; onClose: () => void }) {
  const db = useDb(), u = db.users.find((x) => x.id === t.userId), [text, setText] = useState('');
  const edit = (what: string, change: (x: Ticket) => void) => act(what, 'Support', (d) => change(d.tickets.find((x) => x.id === t.id)!));
  return <Dialog side title={t.subject} onClose={onClose} footer={<>{t.status === 'closed' ? <Button onClick={() => edit('Opened the message again', (x) => { x.status = 'open'; })}>Open again</Button> : <Button onClick={() => edit(`Closed “${t.subject}”`, (x) => { x.status = 'closed'; })}>Close message</Button>}<Button kind="main" disabled={!text.trim()} onClick={() => { edit(`Replied to ${u?.name ?? 'someone'}`, (x) => { x.messages.push({ from: 'team', text: text.trim(), at: Date.now() }); x.status = 'waiting'; }); setText(''); }}>Send reply</Button></>}>
    <div className="row">{u && <Link to={`/admin/users?open=${u.id}`} style={{ textDecoration: 'none' }}><Person name={u.name} sub="Open their account" avatar={u.avatar} /></Link>}<Badge value={t.status} /></div>
    {t.kind === 'Safety' && <p className="note bad">This is about someone's safety. Answer as a person, point to a helpline, and tell the safety lead.</p>}<br />
    <div className="thread">{t.messages.map((m, i) => <div key={i} className={m.from}>{m.text}<small>{m.from === 'team' ? 'Blume team' : u?.name}, {ago(m.at)}</small></div>)}</div><br />
    <Field label="Your reply"><Area value={text} onChange={(e) => setText(e.target.value)} /></Field><h3>Start from</h3><div className="chips">{quick.map((r) => <button key={r} className="chip" onClick={() => setText(r)}>{r.slice(0, 38)}…</button>)}</div></Dialog>;
}
