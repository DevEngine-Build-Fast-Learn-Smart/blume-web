import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, Outlet, useLocation } from 'react-router';
import { isEmail } from '../lib/format';
import { Ghost } from '../shared/art';
import { submit, useDb } from '../store';
import '../styles/site.css';
import { withBase } from '../lib/base';

/** Opens the store if the admin has set a link, or takes an email until then. */
export function GetApp({ children = 'Get the app', className = 'cta' }: { children?: ReactNode; className?: string }) {
  const { site } = useDb();
  const [open, setOpen] = useState(false);
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent), link = apple ? site.appStore || site.playStore : site.playStore || site.appStore;
  if (link) return <a className={className} href={link} target="_blank" rel="noreferrer">{children}</a>;
  return <><button className={className} onClick={() => setOpen(true)}>{children}</button>{open && createPortal(<Waitlist onClose={() => setOpen(false)} />, document.body)}</>;
}

function Waitlist({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState(''), [error, setError] = useState(''), [done, setDone] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="site-dialog" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="wait-title">
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        if (!isEmail(email)) return setError('That email doesn\'t look complete');
        submit((d) => { if (!d.waitlist.some((w) => w.email === email.trim())) d.waitlist.unshift({ email: email.trim(), at: Date.now() }); });
        setDone(true);
      }}>
        <button type="button" className="round" onClick={() => ref.current?.close()} aria-label="Close"><X /></button>
        <Ghost id={done ? 'joyful' : 'hopeful'} size={110} live />
        <h2 id="wait-title">{done ? 'You\'re on the list' : 'Almost ready'}</h2>
        <p>{done ? 'We\'ll send one email when Blume is in the stores. Nothing else.' : 'Blume isn\'t in the stores yet. Leave your email and we\'ll tell you the day it is.'}</p>
        {!done && <><label htmlFor="wait-email">Your email</label><input id="wait-email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} aria-invalid={!!error} aria-describedby="wait-error" />
          <span id="wait-error" className="error" role="alert">{error}</span><button className="cta">Tell me when</button></>}
      </form>
    </dialog>
  );
}

const links = [['Leo\'s story', '/#leo'], ['The app', '/#app'], ['Storybooks', '/#stories'], ['Plans', '/#plans'], ['Questions', '/#questions']];

export default function SiteLayout() {
  const { site, pages, settings } = useDb();
  const [menu, setMenu] = useState(false), [scrolled, setScrolled] = useState(false);
  const { pathname, hash } = useLocation();
  useEffect(() => {
    setMenu(false);
    // Wait a frame, so the section exists when arriving from another page.
    const f = requestAnimationFrame(() => (hash ? document.getElementById(hash.slice(1))?.scrollIntoView() : window.scrollTo(0, 0)));
    return () => cancelAnimationFrame(f);
  }, [pathname, hash]);
  useEffect(() => {
    // Stays clear until the hero and Leo's film have passed.
    const on = () => { const leo = document.getElementById('leo'); setScrolled(scrollY > (leo ? leo.offsetTop + leo.offsetHeight - 70 : 30)); };
    on(); addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, [pathname]);
  if (settings.maintenance) return (
    <main className="resting"><Ghost id="exhausted" face="calm" size={200} live /><h1>Resting for a moment</h1><p>{settings.maintenanceText}</p></main>
  );
  return (
    <div className="site">
      <a className="skip" href="#main">Skip to the page</a>
      <header className={`site-nav${scrolled || menu || pathname !== '/' ? ' solid' : ''}`}>
        <Link to="/" className="brand" aria-label="Blume, home"><img src={withBase('/favicon.svg')} alt="" /><span>BLUME</span></Link>
        <nav className={menu ? 'open' : ''} aria-label="Main">{links.map(([name, to]) => <Link key={to} to={to} onClick={() => setMenu(false)}>{name}</Link>)}</nav>
        <GetApp className="cta small" />
        <button className="burger" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={menu ? 'Close the menu' : 'Open the menu'}>{menu ? <X /> : <Menu />}</button>
      </header>
      <main id="main"><Outlet /></main>
      <footer className="site-foot">
        <div className="foot-top">
          <div><span className="brand"><img src={withBase('/favicon.svg')} alt="" /><span>BLUME</span></span><p>Comfort and company, not medical care. If you might be in danger, call your local emergency number.</p></div>
          <nav aria-label="Policies"><strong>The small print</strong>{pages.filter((p) => p.footer && p.status === 'published').map((p) => <Link key={p.id} to={`/${p.slug}`}>{p.title}</Link>)}</nav>
          <div><strong>Say hello</strong><a href={`mailto:${site.contact}`}>{site.contact}</a><a href="https://findahelpline.com" target="_blank" rel="noreferrer">Find a helpline near you</a><Link to="/admin">Team sign in</Link></div>
        </div>
        <small>© {new Date().getFullYear()} Blume by DevEngine</small>
      </footer>
    </div>
  );
}
