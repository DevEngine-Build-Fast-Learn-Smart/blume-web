import { useEffect, useId, useRef, type CSSProperties } from 'react';
import moodsJson from '../data/moods.json';
import type { Actor, Mood } from '../data/types';
import { withBase } from '../lib/base';

export const MOODS = moodsJson as Mood[];
export const mood = (id: string) => MOODS.find((m) => m.id === id) ?? MOODS[6];
export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A mood ghost in its separate parts, so it can blink, float and look around. */
export function Ghost({ id, face = id, size = 120, live = false, follow = false, style, title }: {
  id: string; face?: string; size?: number | string; live?: boolean; follow?: boolean; style?: CSSProperties; title?: string;
}) {
  const eyes = useRef<HTMLImageElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!follow || calmMotion()) return;
    let frame = 0;
    const look = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = box.current?.getBoundingClientRect();
        if (!r || !eyes.current) return;
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const far = Math.max(Math.hypot(dx, dy), 1), reach = Math.min(far / 300, 1) * 3.4;
        eyes.current.style.translate = `${(dx / far) * reach}% ${(dy / far) * reach * 0.8}%`;
      });
    };
    window.addEventListener('pointermove', look, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', look); };
  }, [follow, face]);
  const part = (name: string, of: string) => withBase(`/art/moods/${of}_${name}.svg`);
  return (
    <span ref={box} className={`ghost${live ? ' ghost-live' : ''}`} style={{ width: size, ...style }} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <img src={part('base', id)} alt="" draggable={false} />
      <img ref={eyes} className="ghost-eyes" src={part('eyes', face)} alt="" draggable={false} />
      <img src={part('mouth', face)} alt="" draggable={false} />
      {mood(face).extra && <img src={part('extra', face)} alt="" draggable={false} />}
    </span>
  );
}

const petal = (l: number, w: number) => `M0 0C${-w * 0.75} ${-l * 0.35} ${-w * 0.6} ${-l} 0 ${-l}C${w * 0.6} ${-l} ${w * 0.75} ${-l * 0.35} 0 0`;
const rings: Record<string, [number, number, number, number][]> = {
  rose: [[6, 1, 0.72, 0], [5, 0.7, 0.56, 0.5], [4, 0.42, 0.36, 0.2]],
  daisy: [[13, 1, 0.3, 0]], blossom: [[5, 0.96, 0.82, 0]], cosmos: [[8, 1, 0.5, 0.2]],
};

/** The same flowers the app's garden grows. Opens when `.grown` is on a parent. */
export function Flower({ type, color, size = 120, seed = 0, delay = 0 }: { type: string; color: string; size?: number; seed?: number; delay?: number }) {
  const id = useId().replace(/:/g, '');
  const lean = (((seed * 37) % 10) / 10 - 0.5) * 22, r = 30, x = 36 + lean;
  return (
    <svg className="flower" width={size * 0.72} height={size} viewBox="0 0 72 100" style={{ '--d': `${delay}s` } as CSSProperties} aria-hidden="true">
      <defs><radialGradient id={id} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={type === 'tulip' ? 42 : r}>
        <stop offset="0" stopColor={`color-mix(in srgb, ${color} 45%, white)`} /><stop offset=".7" stopColor={color} /><stop offset="1" stopColor={`color-mix(in srgb, ${color} 86%, #3b1f4a)`} />
      </radialGradient></defs>
      <path className="stem" pathLength={1} d={`M36 100Q${36 - lean * 0.6} 62 ${x} 36`} fill="none" stroke="#6FA287" strokeWidth="3.2" strokeLinecap="round" />
      <g className="leaf" fill="#86B89B"><path d={`M${36 - lean * 0.2} 80q4 -13 19 -13q-4 12 -19 13`} /><path d={`M${36 - lean * 0.1} 69q-4 -13 -19 -13q4 12 19 13`} /></g>
      <g transform={`translate(${x} 36) rotate(${lean * 0.8})`}><g className="bloom" fill={`url(#${id})`}>
        {type === 'tulip'
          ? [-28, 28, 0].map((a) => <path key={a} transform={`translate(0 15) rotate(${a})`} d={petal(r * 1.35, r * 0.82)} />)
          : (rings[type] ?? rings.cosmos).flatMap(([n, reach, w, turn], k) => Array.from({ length: n }, (_, i) =>
              <path key={`${k}-${i}`} transform={`rotate(${(turn * 180) / Math.PI + (i * 360) / n})`} d={petal(r * reach, r * w)} />))}
        {type !== 'tulip' && <><circle r={type === 'daisy' ? 8 : 5.2} fill="#F6D28B" /><circle r={type === 'daisy' ? 4.4 : 2.9} fill="#E3A35C" /></>}
      </g></g>
    </svg>
  );
}

/** Mori's animation. The player is only fetched when Mori is near the screen. */
export function Mori({ size = 180, speaking = false }: { size?: number | string; speaking?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let anim: { destroy(): void; play(): void; pause(): void } | undefined, gone = false, started = false;
    const watch = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) { anim?.pause(); return; }
      if (anim) { if (!calmMotion()) anim.play(); return; }
      if (started) return;
      started = true;
      const lottie = (await import('lottie-web/build/player/lottie_light')).default;
      if (gone) return;
      anim = lottie.loadAnimation({ container: el, renderer: 'svg', loop: true, autoplay: !calmMotion(), path: withBase(`/art/mori/${speaking ? 'speaking' : 'idle'}.json`) });
    }, { rootMargin: '200px' });
    watch.observe(el);
    return () => { gone = true; watch.disconnect(); anim?.destroy(); };
  }, [speaking]);
  return <div ref={ref} className="mori" style={{ width: size }} aria-hidden="true" />;
}

export function ActorArt({ actor, scale = 1 }: { actor: Actor; scale?: number }) {
  if (actor.kind === 'mori') return <Mori size={150 * scale} />;
  if (actor.kind === 'flower') return <Flower type={actor.type} color={mood(actor.mood).color} size={actor.size * scale} seed={actor.size} />;
  return <Ghost id={actor.mood} face={actor.face} size={actor.size * scale} live />;
}
