import { Bell, BookOpen, ChevronsLeft, CreditCard, ExternalLink, FileText, LayoutDashboard, LifeBuoy, LogOut, Menu as MenuIcon, MessageCircleHeart, Moon, ScrollText, Search, Settings as Cog, ShieldCheck, Smartphone, Sparkles, Sun, Users as UsersIcon, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Navigate, useLocation, Route, Routes, useNavigate } from 'react-router';
import { Ghost } from '../shared/art';
import { dismiss, useDb, useToasts } from '../store';
import '../styles/admin.css';
import Login from './Login';
import Activity from './pages/Activity';
import AppStore from './pages/AppStore';
import Books from './pages/Books';
import MoriPage from './pages/MoriPage';
import Notifications from './pages/Notifications';
import Overview from './pages/Overview';
import Pages from './pages/Pages';
import Settings from './pages/Settings';
import Subscriptions from './pages/Subscriptions';
import Support from './pages/Support';
import Team from './pages/Team';
import Users from './pages/Users';
import World from './pages/World';
import { withBase } from '../lib/base';

const nav = [
  ['', 'Overview', LayoutDashboard], ['users', 'Users', UsersIcon], ['subscriptions', 'Subscriptions', CreditCard], ['support', 'Support', LifeBuoy],
  ['stories', 'Storybooks', BookOpen], ['mori', 'Mori AI', MessageCircleHeart], ['world', 'World and play', Sparkles], ['app', 'App store', Smartphone], ['notifications', 'Notifications', Bell], ['pages', 'Website and pages', FileText],
  ['team', 'Team', ShieldCheck], ['activity', 'Activity', ScrollText], ['settings', 'Settings', Cog],
] as const;

export default function Admin() {
  // A pretend sign-in. Real access control has to happen on a server.
  const [inside, setInside] = useState(() => sessionStorage.getItem('blume-in') === '1');
  const [dark, setDark] = useState(() => localStorage.getItem('blume-dark') === '1');
  useEffect(() => { document.documentElement.dataset.admin = dark ? 'dark' : 'light'; localStorage.setItem('blume-dark', dark ? '1' : '0'); return () => { delete document.documentElement.dataset.admin; }; }, [dark]);
  if (!inside) return <><Login onIn={() => { sessionStorage.setItem('blume-in', '1'); setInside(true); }} /><Toasts /></>;
  return <><Shell dark={dark} setDark={setDark} onOut={() => { sessionStorage.removeItem('blume-in'); setInside(false); }} /><Toasts /></>;
}

function Shell({ dark, setDark, onOut }: { dark: boolean; setDark: (v: boolean) => void; onOut: () => void }) {
  const db = useDb(), { pathname } = useLocation(), [open, setOpen] = useState(false), [thin, setThin] = useState(() => localStorage.getItem('blume-thin') === '1'), [find, setFind] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind(true); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  const waiting: Record<string, number> = { world: db.phraseIdeas.filter((i) => i.status === 'new').length, support: db.tickets.filter((t) => t.status === 'open').length + db.deletions.filter((d) => d.status === 'new').length };
  return (
    <div className={`admin${thin ? ' thin' : ''}`}>
      <aside className={open ? 'open' : ''}>
        <div className="side-top"><img src={withBase('/favicon.svg')} alt="" /><b>BLUME</b><button className="icon-btn only-small" onClick={() => setOpen(false)} aria-label="Close the menu"><X /></button></div>
        <nav aria-label="Admin">{nav.map(([to, name, Icon]) => <NavLink key={to} to={`/admin${to && `/${to}`}`} end={!to} className={!to && pathname === '/admin/' ? 'active' : undefined} onClick={() => setOpen(false)} title={thin ? name : undefined}><Icon /><span>{name}</span>{waiting[to] > 0 && <em aria-label={`${waiting[to]} waiting`}>{waiting[to]}</em>}</NavLink>)}</nav>
        <button className="side-fold" onClick={() => { localStorage.setItem('blume-thin', thin ? '0' : '1'); setThin(!thin); }} aria-label={thin ? 'Widen the menu' : 'Narrow the menu'}><ChevronsLeft /><span>Narrow menu</span></button>
      </aside>
      {open && <button className="veil" onClick={() => setOpen(false)} aria-label="Close the menu" />}
      <div className="main">
        <div className="topbar">
          <button className="icon-btn only-small" onClick={() => setOpen(true)} aria-label="Open the menu"><MenuIcon /></button>
          <button className="find" onClick={() => setFind(true)}><Search /><span>Find a person, story or page</span><kbd>{navigator.userAgent.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd></button>
          <span className="demo">Demo data</span>
          <button className="icon-btn" onClick={() => setDark(!dark)} aria-label={dark ? 'Use light colours' : 'Use dark colours'}>{dark ? <Sun /> : <Moon />}</button>
          <a className="icon-btn" href={withBase('/')} target="_blank" rel="noreferrer" aria-label="Open the website in a new tab"><ExternalLink /></a>
          <button className="icon-btn" onClick={onOut} aria-label="Sign out"><LogOut /></button>
        </div>
        <main><Routes>
          <Route index element={<Overview />} /><Route path="users" element={<Users />} /><Route path="subscriptions" element={<Subscriptions />} /><Route path="support" element={<Support />} />
          <Route path="stories" element={<Books />} /><Route path="mori" element={<MoriPage />} /><Route path="world" element={<World />} /><Route path="app" element={<AppStore />} /><Route path="notifications" element={<Notifications />} />
          <Route path="pages" element={<Pages />} /><Route path="team" element={<Team />} /><Route path="activity" element={<Activity />} /><Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes></main>
      </div>
      {find && <Finder onClose={() => setFind(false)} />}
    </div>
  );
}

function Finder({ onClose }: { onClose: () => void }) {
  const db = useDb(), go = useNavigate(), ref = useRef<HTMLDialogElement>(null), [q, setQ] = useState(''), [at, setAt] = useState(0);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const hits = useMemo(() => {
    const all = [
      ...nav.map(([to, name]) => ({ kind: 'Go to', name, to: `/admin/${to}` })),
      ...db.users.map((u) => ({ kind: 'User', name: `${u.name}${u.email ? `, ${u.email}` : ''}`, to: `/admin/users?open=${u.id}` })),
      ...db.books.map((b) => ({ kind: 'Story', name: b.title, to: `/admin/stories?open=${b.id}` })),
      ...db.pages.map((p) => ({ kind: 'Page', name: p.title, to: `/admin/pages?open=${p.id}` })),
      ...([['Lantern phrases', 'lanterns'], ['Letters from Mori', 'letters'], ['Games and Plus', 'games'], ['Garden, seasons and night hours', 'garden']] as const).map(([name, tab]) => ({ kind: 'World and play', name, to: `/admin/world?tab=${tab}` })),
    ];
    const s = q.trim().toLowerCase();
    return (s ? all.filter((h) => h.name.toLowerCase().includes(s)) : all.slice(0, nav.length)).slice(0, 12);
  }, [q, db]);
  const choose = (i: number) => { const h = hits[i]; if (h) { go(h.to); ref.current?.close(); } };
  return (
    <dialog ref={ref} className="finder" onClose={onClose} onMouseDown={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label="Find anything">
      <label className="search"><Search /><input autoFocus value={q} placeholder="Type a name" aria-label="Find anything" onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={(e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setAt(Math.min(hits.length - 1, at + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setAt(Math.max(0, at - 1)); } if (e.key === 'Enter') choose(at);
      }} /></label>
      <ul>{hits.map((h, i) => <li key={h.to}><button className={i === at ? 'on' : ''} onMouseEnter={() => setAt(i)} onClick={() => choose(i)}><span>{h.name}</span><small>{h.kind}</small></button></li>)}{!hits.length && <li className="none">Nothing called “{q}”</li>}</ul>
    </dialog>
  );
}

function Toasts() {
  const list = useToasts(), ref = useRef<HTMLDivElement>(null);
  // Shown again each time, so it sits above any window that opened since.
  useEffect(() => { const el = ref.current; if (!el) return; if (el.matches(':popover-open')) el.hidePopover(); if (list.length) el.showPopover(); }, [list]);
  return <div ref={ref} popover="manual" className="toasts" role="status">{list.map((t) => <div key={t.id} className={t.bad ? 'bad' : ''}><Ghost id={t.bad ? 'unsure' : 'content'} size={34} /><span>{t.text}</span>{t.undo && <button onClick={() => { dismiss(t.id); t.undo?.(); }}>Undo</button>}<button onClick={() => dismiss(t.id)} aria-label="Dismiss"><X /></button></div>)}</div>;
}
