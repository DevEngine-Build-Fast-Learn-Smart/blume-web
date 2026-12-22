import { motion } from 'motion/react';
import { Fragment, useEffect, useRef, type CSSProperties } from 'react';
import { calmMotion, Ghost } from '../shared/art';

/** Small, quiet moments of motion for the website. Everything here stops when someone asks for less motion. */

const ease = [0.05, 0.7, 0.1, 1] as const;
const line = { visible: { transition: { staggerChildren: 0.07 } } };
const word = {
  hidden: { opacity: 0, y: '0.45em', filter: 'blur(10px)' },
  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease } },
};
const tags = { h1: motion.h1, h2: motion.h2, h3: motion.h3 };

/** A heading whose words arrive one at a time. */
export function Words({ text, as = 'h2', className, now = false, delay = 0 }: { text: string; as?: keyof typeof tags; className?: string; now?: boolean; delay?: number }) {
  const Tag = tags[as];
  const when = now ? { animate: 'visible' } : { whileInView: 'visible', viewport: { once: true, margin: '-10%' } };
  return (
    <Tag className={className} initial="hidden" {...when} variants={{ visible: { transition: { ...line.visible.transition, delayChildren: delay } } }}>
      {text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<motion.span className="word" variants={word}>{w}</motion.span></Fragment>)}
    </Tag>
  );
}

const rand = (i: number, salt: number) => { const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };

/** Soft lights that drift and glow. */
export function Fireflies({ count = 18, color = '#ffe3b8', className = '' }: { count?: number; color?: string; className?: string }) {
  return (
    <div className={`fireflies ${className}`} aria-hidden="true" style={{ '--fc': color } as CSSProperties}>
      {Array.from({ length: count }, (_, i) => <i key={i} style={{
        left: `${rand(i, 1) * 100}%`, top: `${rand(i, 2) * 100}%`, '--x': `${(rand(i, 3) - 0.5) * 160}px`, '--y': `${(rand(i, 4) - 0.5) * 120}px`,
        '--t': `${9 + rand(i, 5) * 10}s`, '--g': `${2 + rand(i, 6) * 3}s`, '--w': `${3 + rand(i, 7) * 4}px`, animationDelay: `${-rand(i, 8) * 12}s, ${-rand(i, 9) * 4}s`,
      } as CSSProperties} />)}
    </div>
  );
}

/** A wave that moves slowly, joining one section to the next. `fill` is the colour of the section above. */
export function Wave({ fill }: { fill: string }) {
  const path = (amp: number) => {
    let d = 'M0 0H2880V28', x = 2880, up = true;
    while (x > 0) { d += `Q${x - 120} ${28 + (up ? -amp : amp)} ${x - 240} 28`; x -= 240; up = !up; }
    return `${d}Z`;
  };
  return (
    <div className="wave" aria-hidden="true">
      <svg viewBox="0 0 2880 60" preserveAspectRatio="none" className="back"><path d={path(16)} fill={fill} /></svg>
      <svg viewBox="0 0 2880 60" preserveAspectRatio="none"><path d={path(11)} fill={fill} /></svg>
    </div>
  );
}

/** A little ghost floating across, minding its own business. */
export const Drifter = ({ id = 'joyful', size = 58, className = '' }: { id?: string; size?: number; className?: string }) => (
  <div className={`drifter ${className}`} aria-hidden="true"><Ghost id={id} size={size} live /></div>
);

/** Twinkles that burst out when a new mood is picked. */
export function Burst({ color }: { color: string }) {
  if (calmMotion()) return null;
  return (
    <div className="burst" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + rand(i, 1) * 0.4, far = 120 + rand(i, 2) * 90;
        return <motion.i key={i} className={i % 3 ? 'star' : 'heart'} style={{ background: i % 2 ? color : '#fff7e6' }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
          animate={{ x: Math.cos(a) * far, y: Math.sin(a) * far * 0.8, scale: [0, 1.2, 0.5], opacity: [1, 1, 0], rotate: rand(i, 3) * 200 - 100 }}
          transition={{ duration: 1 + rand(i, 4) * 0.4, ease: [0.1, 0.7, 0.3, 1] }} />;
      })}
    </div>
  );
}

/** Tiny stars that fall from the pointer. Only for a mouse, and never when motion is turned down. */
export function StarTrail() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!, area = el.parentElement!;
    if (calmMotion() || !matchMedia('(pointer: fine)').matches) return;
    let last = 0;
    const move = (e: PointerEvent) => {
      const now = performance.now();
      if (now - last < 45 || el.childElementCount > 26) return;
      last = now;
      const r = area.getBoundingClientRect(), s = document.createElement('i');
      s.style.left = `${e.clientX - r.left}px`;
      s.style.top = `${e.clientY - r.top}px`;
      el.appendChild(s);
      const dx = (Math.random() - 0.5) * 50, dy = 24 + Math.random() * 40;
      s.animate([
        { opacity: 1, transform: 'translate(-50%, -50%) scale(1) rotate(0deg)' },
        { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.2) rotate(${Math.random() * 240}deg)` },
      ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => s.remove();
    };
    area.addEventListener('pointermove', move, { passive: true });
    return () => area.removeEventListener('pointermove', move);
  }, []);
  return <div ref={box} className="trail" aria-hidden="true" />;
}
