import { Check, ChevronDown, Pause, Play, Phone, RotateCcw, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import type { Book } from '../data/types';
import { money, plural } from '../lib/format';
import { calmMotion, Flower, Ghost, mood, MOODS } from '../shared/art';
import { useDb } from '../store';
import LeoFilm, { BEATS, beatAt, LENGTH } from './LeoFilm';
import { Cover } from './Cover';
import { PhoneDemo } from './PhoneDemo';
import { GetApp } from './SiteLayout';
import { StoryReader } from './StoryReader';
import { withBase } from '../lib/base';
import { Burst, Drifter, Fireflies, StarTrail, Wave, Words } from './Charm';

const rise = { initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-12%' }, transition: { duration: 0.7, ease: [0.05, 0.7, 0.1, 1] as const } };

const stars = Array.from({ length: 60 }, (_, i) => ({ left: `${(i * 61.8) % 100}%`, top: `${(i * 37.7) % 62}%`, '--s': `${1 + (i % 3)}px`, '--d': `${(i % 7) * 0.6}s` }) as CSSProperties);

function Hero() {
  const { site } = useDb();
  const [id, setId] = useState('content'), [picked, setPicked] = useState(false);
  const choose = (next: string) => { setId(next); setPicked(true); };
  const m = mood(id), ref = useRef<HTMLElement>(null), picker = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const drop = useTransform(scrollYProgress, [0, 1], [0, 160]), far = useTransform(scrollYProgress, [0, 1], [0, 90]), gone = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  useEffect(() => {
    const row = picker.current!, on = row.querySelector<HTMLElement>('[aria-checked=true]')!;
    row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: calmMotion() ? 'auto' : 'smooth' });
  }, [id]);
  return (
    <section ref={ref} className="hero" style={{ '--c': m.color, '--deep': m.deep } as CSSProperties}>
      <motion.div className="stars" style={{ y: far }} aria-hidden="true">{stars.map((s, i) => <i key={i} style={s} />)}</motion.div>
      <motion.div className="moon" style={{ y: far }} aria-hidden="true"><i /></motion.div>
      <i className="shoot" aria-hidden="true" /><i className="shoot two" aria-hidden="true" />
      <i className="cloud" aria-hidden="true" /><i className="cloud two" aria-hidden="true" />
      <Fireflies count={22} />
      <svg className="hill back" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden="true"><path d="M0 170C220 60 430 60 660 140S1130 220 1440 80V300H0Z" /></svg>
      <motion.div className="hero-words" style={{ y: drop, opacity: gone }}>
        {site.bannerOn && site.banner && <motion.p className="hero-note" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>{site.banner}</motion.p>}
        <Words key={site.headline} as="h1" text={site.headline} now delay={0.15} />
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.75 }}>{site.sub}</motion.p>
      </motion.div>
      <div className="hero-stage">
        <div className="ghost-wrap"><div className="halo" aria-hidden="true" /><AnimatePresence mode="wait">
          <motion.div key={id} className="hero-ghost" initial={{ opacity: 0, y: 40, scale: 0.86 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -24, scale: 0.94 }} transition={{ duration: 0.28 }}>
            <Ghost id={id} size="100%" live follow title={`${m.name} ghost`} />
            {picked && <Burst color={m.color} />}
          </motion.div>
        </AnimatePresence></div>
        <AnimatePresence mode="wait"><motion.p key={id} className="hero-says" aria-live="polite" initial={{ opacity: 0, scale: 0.85, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}><strong>{m.name}.</strong> {m.validation}</motion.p></AnimatePresence>
      </div>
      <svg className="hill front" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90C260 10 520 20 780 80S1240 130 1440 50V220H0Z" /></svg>
      <div ref={picker} className="picker" role="radiogroup" aria-label="How are you, really?">
        {MOODS.map((x) => <button key={x.id} role="radio" aria-checked={x.id === id} tabIndex={x.id === id ? 0 : -1} onClick={() => choose(x.id)} onKeyDown={(e) => {
          const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          const i = (MOODS.indexOf(x) + step + MOODS.length) % MOODS.length;
          choose(MOODS[i].id);
          (e.currentTarget.parentElement!.children[i] as HTMLElement).focus();
        }}><Ghost id={x.id} size={54} /><span>{x.name}</span></button>)}
      </div>
      <StarTrail />
    </section>
  );
}

function Lines({ beat, t }: { beat: number; t: number }) {
  const b = BEATS[beat];
  return (
    <AnimatePresence mode="wait">
      <motion.p key={beat} className="film-words" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
        {b.text}{b.also && <em style={{ opacity: t >= b.also[0] ? 1 : 0 }}>{b.also[1]}</em>}
      </motion.p>
    </AnimatePresence>
  );
}

/** The film, moved by the scroll, with a version that plays by itself with sound. */
function LeoSection() {
  const ref = useRef<HTMLElement>(null), time = useRef(0);
  const [state, setState] = useState({ beat: 0, t: 0 }), [cinema, setCinema] = useState(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useEffect(() => scrollYProgress.on('change', (v) => {
    const t = Math.min(LENGTH, (v / 0.95) * LENGTH), beat = beatAt(t), also = BEATS[beat].also;
    time.current = t;
    setState((s) => (s.beat === beat && (!also || s.t >= also[0] === t >= also[0]) ? s : { beat, t }));
  }), [scrollYProgress]);
  return (
    <section id="leo" ref={ref} className="leo">
      <div className="leo-stick">
        <LeoFilm time={() => time.current} />
        <h2 className="sr">Leo's story</h2>
        <ol className="sr">{BEATS.map((b) => <li key={b.at}>{b.text} {b.also?.[1]}</li>)}</ol>
        <div aria-hidden="true"><Lines {...state} /></div>
        <button className="cinema-open" onClick={() => setCinema(true)}><Play />Watch with sound</button>
        <motion.div className="leo-bar" style={{ scaleX: scrollYProgress }} />
      </div>
      {cinema && <Cinema onClose={() => setCinema(false)} />}
    </section>
  );
}

function Cinema({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(true), [s, setS] = useState({ beat: 0, t: 0 });
  useEffect(() => {
    dialog.current?.showModal();
    audio.current?.play().catch(() => setPlaying(false));
  }, []);
  const over = s.t >= LENGTH;
  return (
    <dialog ref={dialog} className="cinema" onClose={onClose} aria-label="Leo's story, with sound">
      <LeoFilm time={() => audio.current?.currentTime ?? 0} />
      <Lines {...s} />
      <button className="round cinema-close" onClick={() => dialog.current?.close()} aria-label="Close"><X /></button>
      <button className="cinema-open" onClick={() => {
        const a = audio.current!;
        if (over) a.currentTime = 0;
        a.paused || over ? a.play() : a.pause();
      }}>{over ? <><RotateCcw />Watch again</> : playing ? <><Pause />Pause</> : <><Play />Play</>}</button>
      <audio ref={audio} src={withBase('/audio/leo_story.m4a')} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={(e) => { const t = e.currentTarget.currentTime; setS({ t, beat: beatAt(t) }); }} />
    </dialog>
  );
}

const steps = [
  ['Say how you feel, without words', 'Fifteen little ghosts, from exhausted to joyful. Tap the one that looks like you. Write a line, a page, or nothing.'],
  ['Talk to Mori at any hour', 'Mori is a small lantern spirit who listens first. Mori isn\'t a person and never pretends to be, and knows when to send you to someone who is.'],
  ['Breathe until it\'s quieter', 'Four gentle patterns, rain and ocean sounds you can mix, and a way back to the room when everything is too loud.'],
  ['Watch something grow from it', 'Every reflection becomes a flower, even the sad ones. No streaks. Nothing wilts if you stay away.'],
];

function AppTour() {
  const [on, setOn] = useState(0), list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const watch = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setOn(Number((e.target as HTMLElement).dataset.i)); }), { rootMargin: '-48% 0px -48% 0px' });
    list.current!.querySelectorAll('[data-i]').forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, []);
  return (
    <section id="app" className="tour" data-on={on}>
      <div className="tour-phone"><PhoneDemo screen={on} /></div>
      <div ref={list} className="tour-steps">{steps.map(([h, p], i) => <article key={h} data-i={i} className={i === on ? 'on' : ''}><h2>{h}</h2><p>{p}</p></article>)}</div>
    </section>
  );
}

function Stories() {
  const { books } = useDb(), [open, setOpen] = useState<Book | null>(null);
  const shelf = books.filter((b) => b.status === 'published' && b.pages.length);
  if (!shelf.length) return null;
  return (
    <section id="stories" className="stories">
      <Wave fill="#fffafa" /><Fireflies count={16} /><Drifter /><Drifter id="loved" size={44} className="late" />
      <motion.div className="head" {...rise}><Words text="Storybooks, read to you by Mori" /><p>Written for small children, and for anyone who still needs one. Open a book. It's a real one from the app.</p></motion.div>
      <div className="shelf">{shelf.map((b, i) => (
        <motion.button key={b.id} className="book" onClick={() => setOpen(b)} {...rise} transition={{ ...rise.transition, delay: i * 0.1 }}
          onPointerMove={(e) => { if (calmMotion()) return; const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`); e.currentTarget.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 18}deg`); }}
          onPointerLeave={(e) => { e.currentTarget.style.removeProperty('--rx'); e.currentTarget.style.removeProperty('--ry'); }}>
          <Cover book={b} /><span className="book-text">{b.description}</span><span className="book-open"><Play />{plural(b.pages.length, 'page')}</span>
        </motion.button>
      ))}</div>
      {open && <StoryReader book={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Honest() {
  const { helplines } = useDb();
  return (
    <section className="honest">
      <Wave fill="#2b1f4b" /><i className="blob" aria-hidden="true" /><i className="blob two" aria-hidden="true" />
      <motion.div {...rise}><Words text="A companion, not a cure" />
        <p>Blume won't promise to fix you. You aren't broken. It can't diagnose or treat anything, and it will never replace a person who knows you or a professional who can help.</p>
        <p>Your reflections are yours. Nobody on our team can read them. <Link to="/privacy">How we handle your data</Link></p></motion.div>
      <motion.div className="lines" {...rise}><h3>If today is too heavy, please talk to someone now</h3>
        <ul>{helplines.map((h, i) => <motion.li key={h.id} initial={{ opacity: 0, x: 18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.25 + i * 0.12, ease: [0.05, 0.7, 0.1, 1] }}><a href={`tel:${h.number.replace(/[^\d+]/g, '')}`}><Phone /><span><b>{h.number}</b>{h.name}<small>{h.region}. {h.hours}</small></span></a></motion.li>)}</ul>
        <a href="https://findahelpline.com" target="_blank" rel="noreferrer">Find a line in another country</a></motion.div>
    </section>
  );
}

function Plans() {
  const { plans } = useDb(), [year, setYear] = useState(true);
  return (
    <section id="plans" className="plans">
      <Wave fill="#f6d3de" />
      <motion.div className="head" {...rise}><Words text="Free when you need it most" /><p>Reflections, breathing and helplines will never cost anything.</p>
        <div className="seg" role="group" aria-label="Billing"><button aria-pressed={!year} onClick={() => setYear(false)}>Monthly</button><button aria-pressed={year} onClick={() => setYear(true)}>Yearly</button></div></motion.div>
      <div className="plan-row">{plans.filter((p) => p.active).map((p, i) => {
        const saving = p.month ? Math.round((1 - p.year / (p.month * 12)) * 100) : 0;
        return (
          <motion.article key={p.id} className={`plan${p.highlight ? ' best' : ''}`} {...rise} transition={{ ...rise.transition, delay: i * 0.08 }}>
            {p.highlight && <span className="loved">Most loved</span>}<h3>{p.name}</h3><p>{p.tagline}</p>
            <div className="price"><motion.b key={`${year}`} initial={{ opacity: 0, y: -16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 20 }}>{money(year ? p.year : p.month)}</motion.b>{p.month > 0 && <span>a {year ? 'year' : 'month'}{year && saving > 0 && <em>Save {saving}%</em>}</span>}</div>
            <ul>{p.features.map((f) => <li key={f}><Check />{f}</li>)}</ul>
            <GetApp className={p.highlight ? 'cta' : 'cta quiet'}>{p.trialDays ? `Try ${p.trialDays} days free` : 'Start free'}</GetApp>
          </motion.article>
        );
      })}</div>
    </section>
  );
}

export default function Landing() {
  const { faqs } = useDb();
  useEffect(() => { document.title = 'Blume: you are not alone'; }, []);
  return (
    <MotionConfig reducedMotion="user">
      <Hero /><LeoSection /><AppTour /><Stories /><Honest /><Plans />
      <section id="questions" className="faq"><Words text="Good questions" />
        <div>{faqs.map((f) => <details key={f.id}><summary>{f.q}<ChevronDown /></summary><p>{f.a}</p></details>)}</div></section>
      <section className="ending">
        <Wave fill="#fffafa" /><Fireflies count={20} color="#fff6d8" />
        <motion.div {...rise}><Words text="Come as you are." /><p>We'll leave a light on.</p><GetApp>Get Blume</GetApp></motion.div>
        <motion.div className="meadow" initial="off" whileInView="on" viewport={{ once: true, margin: '-15%' }} onViewportEnter={(e) => (e?.target as HTMLElement | undefined)?.classList.add('grown')} aria-hidden="true">
          {Array.from({ length: 26 }, (_, i) => { const m = MOODS[(i * 4) % 15]; return <Flower key={i} type={m.flower} color={m.color} size={90 + ((i * 53) % 80)} seed={i} delay={(Math.abs(i - 13) / 13) * 0.9} />; })}
        </motion.div>
        <motion.div className="peek left" initial={{ y: 120 }} whileInView={{ y: 0 }} viewport={{ once: true }} transition={{ delay: 1.4, type: 'spring', stiffness: 90, damping: 12 }} aria-hidden="true"><Ghost id="joyful" size={96} live /></motion.div>
        <motion.div className="peek right" initial={{ y: 120 }} whileInView={{ y: 0 }} viewport={{ once: true }} transition={{ delay: 1.9, type: 'spring', stiffness: 90, damping: 12 }} aria-hidden="true"><Ghost id="loved" size={78} live /></motion.div>
      </section>
    </MotionConfig>
  );
}
