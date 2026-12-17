import { AlertTriangle, CreditCard, LifeBuoy, Rocket, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ago, DAY, money, num, plural } from '../../lib/format';
import { Ghost, MOODS } from '../../shared/art';
import { useDb } from '../../store';
import { Empty, PageHead, Panel, Segments, Stat } from '../ui';

// Sample shares. With a server these would arrive already anonymous and added up.
const shares = [7, 12, 8, 3, 6, 11, 13, 8, 5, 6, 8, 5, 4, 2, 2];
const short = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export default function Overview() {
  const db = useDb(), [days, setDays] = useState<'7' | '30' | '90'>('30');
  const span = Number(days) * DAY, now = Date.now();
  const inside = (t: number, back = 0) => t > now - span * (back + 1) && t <= now - span * back;
  const change = (a: number, b: number) => (b ? { note: `${Math.abs(Math.round(((a - b) / b) * 100))}% against the ${days} days before`, up: a >= b } : { note: 'Nothing to compare yet' });
  const joined = db.users.filter((u) => inside(u.joined)).length, joinedBefore = db.users.filter((u) => inside(u.joined, 1)).length;
  const income = (back: number) => db.payments.filter((p) => p.status === 'paid' && inside(p.at, back)).reduce((s, p) => s + p.amount, 0);
  const paying = db.users.filter((u) => u.subStatus === 'active').length;
  const line = useMemo(() => Array.from({ length: Number(days) }, (_, i) => { const at = now - (Number(days) - 1 - i) * DAY; return { day: short(at), people: db.users.filter((u) => u.joined <= at).length }; }), [db.users, days]); // eslint-disable-line
  const low = Math.max(0, Math.floor(((line[0]?.people ?? 0) * 0.9) / 10) * 10);
  const todo = [
    ...db.tickets.filter((t) => t.status === 'open').map((t) => ({ id: t.id, icon: t.kind === 'Safety' ? <AlertTriangle /> : <LifeBuoy />, text: t.subject, note: `${t.kind}, ${ago(t.at)}`, to: `/admin/support?open=${t.id}` })),
    ...db.deletions.filter((d) => d.status === 'new').map((d) => ({ id: d.id, icon: <Trash2 />, text: `Delete request from ${d.email}`, note: `Due in ${plural(Math.max(0, Math.ceil((d.due - now) / DAY)), 'day')}`, to: '/admin/support?tab=deletions' })),
    ...db.releases.filter((r) => r.status === 'draft').map((r) => ({ id: r.id, icon: <Rocket />, text: `${r.platform} ${r.version} is ready to send`, note: 'Draft release', to: '/admin/app' })),
  ];
  const failed = db.users.filter((u) => u.subStatus === 'past_due').length;
  if (failed) todo.push({ id: 'failed', icon: <CreditCard />, text: `${plural(failed, 'payment')} didn't go through`, note: 'Subscriptions', to: '/admin/subscriptions' });
  return (
    <>
      <PageHead title="Good to see you" note="How the garden is doing, and who could use a hand."><Segments label="Time range" value={days} onChange={setDays} options={[['7', '7 days'], ['30', '30 days'], ['90', '90 days']]} /></PageHead>
      <div className="stats">
        <Stat label="People with Blume" value={num(db.users.length)} note={`${num(db.users.filter((u) => inside(u.lastSeen)).length)} opened it in this time`} />
        <Stat label="New people" value={num(joined)} {...change(joined, joinedBefore)} />
        <Stat label="Paying members" value={num(paying)} note={`${plural(db.users.filter((u) => u.subStatus === 'trial').length, 'person', 'people')} on a trial`} />
        <Stat label="Income" value={money(Math.round(income(0)))} {...change(income(0), income(1))} />
      </div>
      <div className="cols same">
        <Panel className="w8" title="People with Blume" note={`Total at the end of each day. The scale starts at ${low}.`}>
          <div className="chart"><ResponsiveContainer><AreaChart data={line} margin={{ left: -14, right: 8, top: 8 }}>
            <defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--s1)" stopOpacity=".32" /><stop offset="1" stopColor="var(--s1)" stopOpacity="0" /></linearGradient></defs>
            <CartesianGrid vertical={false} stroke="var(--line)" /><XAxis dataKey="day" tickLine={false} axisLine={false} minTickGap={44} tick={{ fill: 'var(--muted)' }} /><YAxis domain={[low, 'auto']} tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: 'var(--muted)' }} />
            <Tooltip cursor={{ stroke: 'var(--muted)' }} content={({ active, payload }) => (active && payload?.[0] ? <div className="chart-tip"><b>{plural(payload[0].value as number, 'person', 'people')}</b>{payload[0].payload.day}</div> : null)} />
            <Area type="monotone" dataKey="people" stroke="var(--s1)" strokeWidth={2} fill="url(#fill)" activeDot={{ r: 5, stroke: 'var(--card)', strokeWidth: 2 }} />
          </AreaChart></ResponsiveContainer></div>
        </Panel>
        <Panel className="w4" title="Needs you" note={todo.length ? undefined : 'Nothing is waiting'}>
          {todo.length ? <div className="list">{todo.slice(0, 5).map((t) => <Link key={t.id} to={t.to}><span className="item-art" style={{ background: 'var(--tint)', color: 'var(--plum)' }}>{t.icon}</span><span className="grow"><b>{t.text}</b><small>{t.note}</small></span></Link>)}</div> : <Empty text="All quiet. Go and have some tea." />}
        </Panel>
        <Panel className="w12" title="How people feel" note="Share of all check-ins, sample figures. Never shown for one person.">
          <div className="table-wrap" style={{ margin: 0 }}><div className="moods" style={{ minWidth: 860 }}>{MOODS.map((m, i) => <div key={m.id} title={`${m.name}: ${shares[i]}%`}><span>{shares[i]}%</span><Ghost id={m.id} size={44} /><i style={{ height: shares[i] * 9, background: m.color }} /><small>{m.name}</small></div>)}</div></div>
        </Panel>
        <Panel className="w12" title="Just happened" action={<Link to="/admin/activity">See all</Link>}><div className="list">{db.audit.slice(0, 5).map((e) => <div key={e.id}><span className="grow"><b>{e.what}</b><small>{e.who}, {ago(e.at)}</small></span></div>)}</div></Panel>
      </div>
    </>
  );
}
