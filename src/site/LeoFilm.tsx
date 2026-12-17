import { useEffect, useRef } from 'react';
import { Flower, Mori, mood } from '../shared/art';
import { withBase } from '../lib/base';

/**
 * Leo's story, drawn from a single number: the time in seconds. Scrolling or a
 * clock can drive it. Same scenes and timing as the app's film.
 */
export const LENGTH = 31;
const LOOP = 3.8, FLOOR = 845, TAU = Math.PI * 2;

export const BEATS: { at: number; text: string; also?: [number, string] }[] = [
  { at: 0, text: 'Leo told everyone he was fine.' },
  { at: 3.3, text: 'But inside, the thoughts never stopped.' },
  { at: 7, text: 'Some nights, it was too heavy to hold.' },
  { at: 10.1, text: 'So he took one small breath.' },
  { at: 12.8, text: 'Every morning, the fight began again.' },
  { at: 16.6, text: 'His heart raced in crowds.\nHe stayed anyway.' },
  { at: 20.7, text: 'Some days he won.\nSome days he only rested.', also: [22.5, 'Both counted.'] },
  { at: 23.8, text: 'It wasn\'t all okay.\nHe kept going anyway.' },
  { at: 27.5, text: 'You don\'t have to have everything figured out.', also: [29.2, 'You\'re not alone.\nLet\'s grow gently, together.'] },
];
export const beatAt = (t: number) => BEATS.findLastIndex((b) => t >= b.at);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const during = (t: number, a: number, b: number, fade = 0.6) => ramp(t, a, a + fade) * (1 - ramp(t, b - fade, b));
function track(t: number, keys: [number, number][]) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * ramp(t, keys[i - 1][0], keys[i][0]);
  return keys[keys.length - 1][1];
}
type C3 = [number, number, number];
const hex = (h: string): C3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as C3;
const mix = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join('')}`; };
const fade = (h: string, a: number) => `rgba(${hex(h).join(',')},${clamp(a)})`;
/** Random but the same on every frame. */
const chance = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const sunk = (t: number) => track(t, [[4.9, 0], [6.4, 1], [13.7, 1], [14.4, 0.41], [14.65, 0.4], [15.15, 1], [15.4, 1], [16.2, 0], [20.5, 0], [21.5, 1], [23.8, 1], [24.8, 0]]);

function shotAt(w: number, h: number, t: number) {
  const wide = w > h * 1.05, end = ramp(t, 26.9, 28.4);
  const fit = wide ? h * 0.8 : Math.min(h * 0.62, w * 1.5);
  const zoom = track(t, [[0, 1], [3.2, 1.04], [6.6, 1.2], [9.8, 1.3], [11.6, 1.36], [13.6, 1.24], [16.2, 0.98], [18.5, 1.04], [20, 0.96], [21.8, 1.16], [24.6, 0.94], [27.2, 1.02], [29, 0.9]]);
  const x = w * (wide ? 0.68 - 0.06 * end : 0.5 - 0.17 * end), ground = h * (wide ? 0.9 : 0.86), scale = (fit / 960) * zoom;
  return { wide, x, ground, scale, moriX: w * (wide ? 0.82 : 0.73), at: (px: number, py: number): [number, number] => [x + (px - 320) * scale, ground + (py - FLOOR) * scale] };
}
type Shot = ReturnType<typeof shotAt>;

const thoughts: [string, number, number][] = [['What if it goes wrong?', -1, 0.06], ['I should be further by now', 1, 0.16], ['Not good enough', -1, 0.34], ['Why am I like this?', 1, 0.45], ['Nobody would get it', -1, 0.6], ['I\'m so tired', 1, 0.7]];
const daily: [string, number, number, number, number, boolean][] = [['Stay in bed', -1, 0.08, 13.2, 15.7, false], ['You can\'t do today', 1, 0.2, 13.8, 15.9, false], ['I can try', 1, 0.46, 15.3, 16.9, true], ['Everyone can tell', -1, 0.08, 17.2, 19.3, false], ['Just go home', 1, 0.2, 17.6, 19.4, false], ['One more step', 1, 0.46, 18.8, 20.7, true]];

function draw(c: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const s = shotAt(w, h, t), outside = ramp(t, 23.5, 24.9), street = during(t, 16.1, 21.1, 0.9);
  c.clearRect(0, 0, w, h);
  if (outside < 1 && street < 1) room(c, w, h, s, t);
  // Fading a whole scene this way is a little see-through, which suits a dissolve.
  if (street > 0) { c.globalAlpha = street; town(c, w, h, s, t); c.globalAlpha = 1; }
  shade(c, w, h, s, t);
  if (outside > 0) { c.globalAlpha = outside; path(c, w, h, s, t); c.globalAlpha = 1; }
  thread(c, w, h, s, t);
  words(c, w, h, s, t);
}

function glow(c: CanvasRenderingContext2D, [x, y]: [number, number], r: number, stops: [number, string][], box?: [number, number, number, number]) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([o, v]) => g.addColorStop(o, v));
  c.fillStyle = g;
  box ? c.fillRect(...box) : c.fillRect(x - r, y - r, r * 2, r * 2);
}
function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[], fill: string) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }

function room(c: CanvasRenderingContext2D, w: number, h: number, s: Shot, t: number) {
  const dark = track(t, [[2.4, 0], [5, 1], [10.2, 1], [12, 0.75], [13.8, 0.06], [17, 0.06], [20, 0.9], [22, 0.9], [23.5, 0.8]]), morning = during(t, 12.4, 19, 1.4);
  const tone = (evening: string, day: string, night: string) => mix(mix(evening, day, morning), night, dark);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, tone('#3B2C5E', '#6E639F', '#15112B')); g.addColorStop(1, tone('#5E3F72', '#B58FB0', '#241C42'));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.save(); c.translate(s.x, s.ground); c.scale(s.scale, s.scale); c.translate(-320, -FLOOR);
  c.fillStyle = tone('#4A335F', '#7A6092', '#191430'); c.fillRect(-4000, 800, 8640, 2000);
  rounded(c, 76, 44, 488, 532, [244, 244, 38, 38], mix('#76558C', '#352A58', dark));
  c.save(); c.beginPath(); c.roundRect(92, 60, 456, 500, [228, 228, 22, 22]); c.clip();
  const sky = c.createLinearGradient(0, 60, 0, 560);
  sky.addColorStop(0, tone('#5A4C94', '#8AA2DA', '#1F1D47')); sky.addColorStop(1, tone('#E7A0A8', '#FFDDBB', '#3B3470'));
  c.fillStyle = sky; c.fillRect(92, 60, 456, 500);
  const sun = 520 - 250 * ramp(t, 12.6, 16.6), moon = 260 - 60 * ramp(t, 20.6, 24), lit = ramp(t, 20, 21.4);
  disc(c, 440, sun, 74, fade('#FFE6B8', 0.28 * morning)); disc(c, 440, sun, 40, fade('#FFF0CF', 0.95 * morning));
  disc(c, 190, moon, 58, fade('#DCD8FF', 0.14 * lit)); disc(c, 190, moon, 30, fade('#F1EEFF', 0.9 * lit));
  for (let i = 0; i < 9; i++) {
    const x = 92 + i * 54, top = 430 + chance(i) * 70;
    c.fillStyle = fade('#1A1738', 0.55 + 0.3 * dark); c.fillRect(x, top, 55, 560 - top);
    for (let j = 0; j < 3; j++) if (chance(i * 9 + j) > 0.5) { c.fillStyle = fade('#F6CE8E', 0.65); c.fillRect(x + 10 + (j % 2) * 20, top + 14 + j * 22, 8, 10); }
  }
  rain(c, 92, 60, 456, 500, t, during(t, 6.2, 13.4, 1.4), 34);
  c.fillStyle = fade('#352A58', 0.9); c.fillRect(316, 60, 8, 500); c.fillRect(92, 316, 456, 8);
  c.restore();
  const cover = mix('#8E6BA6', '#433566', dark);
  rounded(c, -90, 632, 820, 174, 34, mix(cover, '#000000', 0.22)); rounded(c, -104, 618, 848, 98, 40, cover); rounded(c, 496, 560, 208, 82, 36, mix(cover, '#F3E3F5', 0.2));
  shadow(c); c.restore();
  const breath = Math.max(during(t, 10.3, 13.8, 1.5), during(t, 21.2, 25, 1.4) * 0.7);
  if (breath > 0) glow(c, s.at(320, 540), Math.max(w, h) * (0.16 + 0.42 * breath), [[0, fade('#FFD9A8', 0.55 * breath)], [0.5, fade('#F2A7B8', 0.2 * breath)], [1, fade('#F2A7B8', 0)]]);
}
function shadow(c: CanvasRenderingContext2D) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(320, 843, 115, 16, 0, 0, TAU); c.fill(); }

function shade(c: CanvasRenderingContext2D, w: number, h: number, s: Shot, t: number) {
  const v = during(t, 4, 12.4, 2.4) + during(t, 13.6, 15.9, 0.9) * 0.25 + during(t, 17.2, 19.3, 0.7) * 0.8 + during(t, 20.8, 24, 1) * 0.5;
  if (v > 0) glow(c, s.at(320, 420), Math.max(w, h) * 0.72, [[0.3, fade('#0A0718', 0)], [1, fade('#0A0718', 0.78 * v)]], [0, 0, w, h]);
}

function rain(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number, amount: number, drops: number) {
  if (amount <= 0) return;
  c.strokeStyle = fade('#C9D3FF', 0.34 * amount); c.lineWidth = Math.max(1, Math.min(w, 900) / 320); c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < drops; i++) {
    const fall = (chance(i * 3 + 1) + t * (0.9 + chance(i * 3 + 2) * 0.6)) % 1, px = x + chance(i * 3) * w * 1.1 - fall * w * 0.04, py = y + fall * h;
    c.moveTo(px, py); c.lineTo(px - h * 0.006, py + h * 0.055);
  }
  c.stroke();
}

function town(c: CanvasRenderingContext2D, w: number, h: number, s: Shot, t: number) {
  const unit = 960 * s.scale, g = c.createLinearGradient(0, 0, 0, s.ground);
  g.addColorStop(0, '#6F78B8'); g.addColorStop(0.6, '#C9A3C4'); g.addColorStop(1, '#F3C9B8');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const walked = track(t, [[16.6, 0], [17.8, 1], [18.9, 1], [20.6, 2.4]]);
  ['#A392C6', '#8775AD'].forEach((color, row) => {
    const wide = unit * (0.2 + 0.06 * row), shift = walked * unit * (0.04 + 0.07 * row);
    for (let i = 0; i < Math.ceil(w / wide) + 3; i++) {
      const x = i * wide - shift - wide / 2, tall = unit * (0.62 - 0.2 * row + chance(i + row * 40) * 0.22), top = s.ground - tall;
      rounded(c, x, top, wide * 0.94, tall, [wide * 0.12, wide * 0.12, 0, 0], color);
      for (let k = 0; k < 6; k++) rounded(c, x + wide * (0.2 + 0.36 * (k % 2)), top + wide * (0.22 + 0.36 * Math.floor(k / 2)), wide * 0.17, wide * 0.2, wide * 0.04, fade('#FFE9CF', chance(i * 7 + k) > 0.5 ? 0.5 : 0.18));
    }
  });
  const road = c.createLinearGradient(0, s.ground - unit * 0.05, 0, h);
  road.addColorStop(0, '#8A739F'); road.addColorStop(1, '#4E3D6C');
  c.fillStyle = road; c.fillRect(0, s.ground - unit * 0.05, w, h);
  const many = s.wide ? 14 : 9;
  for (let i = 0; i < many; i++) {
    const way = i % 2 ? -1 : 1, across = (((chance(i + 60) + way * t * (0.05 + chance(i + 80) * 0.05)) % 1) + 1) % 1;
    person(c, w / 2 + (across - 0.5) * (w + unit * 0.5), s.ground - unit * 0.02 * (i % 3), unit * (0.6 + chance(i + 20) * 0.12), t * 6 + i * 1.7, mix('#6B5A94', '#4F4079', i / many), i);
  }
  c.save(); c.translate(s.x, s.ground); c.scale(s.scale, s.scale); c.translate(-320, -FLOOR); shadow(c); c.restore();
  const racing = during(t, 17.1, 19.5, 0.5), [hx, hy] = s.at(320, 420);
  if (racing > 0) for (let i = 0; i < 2; i++) {
    const k = (t / 0.42 + i * 0.5) % 1;
    c.strokeStyle = fade('#FFD3DE', 0.6 * (1 - k) * racing); c.lineWidth = unit * 0.008; c.beginPath(); c.arc(hx, hy, unit * (0.1 + 0.2 * k), 0, TAU); c.stroke();
  }
}

/** Someone walking past: a soft shape, with no face to judge anyone. */
function person(c: CanvasRenderingContext2D, x: number, y: number, tall: number, stride: number, color: string, look: number) {
  c.save(); c.translate(x, y); c.scale(tall, tall); c.fillStyle = color;
  const bob = -Math.abs(Math.sin(stride)) * 0.012, hip = bob - 0.46;
  for (const side of [-1, 1]) {
    const step = side * Math.sin(stride) * 0.085, lift = Math.max(0, side * Math.cos(stride)) * 0.03;
    c.beginPath(); c.moveTo(-0.07, hip); c.lineTo(0.07, hip); c.quadraticCurveTo(0.06, -0.22, step + 0.03, -0.02 - lift); c.lineTo(step - 0.03, -0.02 - lift); c.quadraticCurveTo(-0.06, -0.22, -0.07, hip); c.fill();
    c.beginPath(); c.roundRect(step - 0.042, -0.035 - lift, 0.084, 0.035, 0.016); c.fill();
  }
  c.beginPath(); c.moveTo(-0.03, bob - 0.845); c.quadraticCurveTo(-0.125, bob - 0.82, -0.13, bob - 0.7); c.lineTo(-0.135, bob - 0.4); c.quadraticCurveTo(0, bob - 0.36, 0.135, bob - 0.4); c.lineTo(0.13, bob - 0.7); c.quadraticCurveTo(0.125, bob - 0.82, 0.03, bob - 0.845); c.fill();
  c.fillRect(-0.03, bob - 0.88, 0.06, 0.06);
  c.beginPath(); c.ellipse(0, bob - 0.925, 0.0625, 0.075, 0, 0, TAU); c.fill();
  c.beginPath();
  if (look % 4 === 0) c.roundRect(-0.078, bob - 1.01, 0.156, 0.21, 0.075);
  else if (look % 4 === 1) c.arc(0, bob - 1.015, 0.035, 0, TAU);
  else if (look % 4 === 2) c.roundRect(-0.17, bob - 0.78, 0.17, 0.28, 0.05);
  else c.roundRect(-0.068, bob - 1.005, 0.168, 0.05, 0.025);
  c.fill(); c.restore();
}

function path(c: CanvasRenderingContext2D, w: number, h: number, s: Shot, t: number) {
  const dawn = ramp(t, 25.6, 29.6), g = c.createLinearGradient(0, 0, 0, s.ground);
  g.addColorStop(0, mix('#2A2350', '#54427F', dawn)); g.addColorStop(0.55, mix('#54447F', '#B9749F', dawn)); g.addColorStop(1, mix('#8A628F', '#FFC79E', dawn));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  glow(c, [w * (s.wide ? 0.74 : 0.56), s.ground - h * 0.12], Math.max(w, h) * (0.24 + 0.2 * dawn), [[0, fade('#FFE9C4', 0.35 + 0.5 * dawn)], [0.42, fade('#FFC4A6', 0.12 + 0.26 * dawn)], [1, fade('#FFC4A6', 0)]]);
  const walked = ramp(t, 24.4, 28);
  ([[0.15, '#57457F', '#A06C9F'], [0.085, '#43356A', '#7D5389'], [0.015, '#2F2551', '#573C6E']] as [number, string, string][]).forEach(([rise, a, b], i) => {
    const shift = walked * (0.5 + i * 0.8) + i * 1.9;
    c.fillStyle = mix(a, b, dawn); c.beginPath(); c.moveTo(0, h);
    for (let k = 0; k <= 40; k++) { const x = k / 40; c.lineTo(x * w, s.ground - h * rise + Math.sin(x * (4.2 + i) + shift) * h * 0.02 + Math.sin(x * 9 + shift * 1.7) * h * 0.006); }
    c.lineTo(w, h); c.fill();
  });
  rain(c, 0, 0, w, h, t, 1 - ramp(t, 25.4, 28.2), s.wide ? 80 : 40);
  c.save(); c.translate(s.x, s.ground); c.scale(s.scale, s.scale); c.translate(-320, -FLOOR); shadow(c); c.restore();
}

/** Anxiety: a tangled thread that holds on, gets pushed back, and becomes his path. */
function thread(c: CanvasRenderingContext2D, w: number, h: number, s: Shot, t: number) {
  const drawn = ramp(t, 3.4, 6.4);
  if (drawn <= 0) return;
  const loose = ramp(t, 22.6, 24.8), grip = track(t, [[10.6, 1], [12.2, 0.15], [13.2, 0.3], [15.15, 1.15], [15.5, 1.1], [16.2, 0.2], [17, 0.35], [18.1, 1.3], [18.7, 1.35], [19.2, 0.15], [20.4, 0.1], [21.6, 0.5], [22.6, 0.2]]);
  const [hx, hy] = s.at(320, 178 + 170 * sunk(t)), r = 215 * s.scale * (1.5 - 0.5 * grip), n = 240;
  c.beginPath();
  for (let i = 0; i <= n * drawn; i++) {
    const u = i / n, a = u * 46 + t * 0.5, wob = 0.62 + 0.38 * Math.sin(u * 31 + t * 0.9), k = ramp(loose, u * 0.35, 0.65 + u * 0.35);
    const kx = hx + Math.cos(a) * r * wob, ky = hy + Math.sin(a * 1.13 + 0.6) * r * 0.86 * wob, px = w * (u * 1.1 - 0.05), py = s.ground + 6 + h * (0.012 * Math.sin(u * 17) + 0.008 * Math.sin(u * 37 + 1));
    c.lineTo(kx + (px - kx) * k, ky + (py - ky) * k);
  }
  c.strokeStyle = fade(mix('#B9A8E8', '#FFE3B8', loose), (0.08 + 0.42 * grip) * (1 - loose) + 0.8 * loose); c.lineWidth = 1.3 + 1.7 * loose; c.lineJoin = c.lineCap = 'round'; c.stroke();
}

function words(c: CanvasRenderingContext2D, w: number, h: number, s: Shot, t: number) {
  const size = s.wide ? Math.min(24, Math.max(15, h / 36)) : Math.min(24, Math.max(15, w / 22));
  const put = (text: string, side: number, high: number, i: number, seen: number, his = false) => {
    if (seen <= 0) return;
    const font = his ? size * 1.2 : size, lines: string[] = [''];
    c.font = `italic 500 ${font}px Cormorant, Georgia, serif`;
    for (const word of text.split(' ')) { const last = lines.length - 1, next = `${lines[last]} ${word}`.trim(); if (c.measureText(next).width > font * 6.2 && lines[last]) lines.push(word); else lines[last] = next; }
    const near = 190 * s.scale + 14, x = s.wide ? s.x + side * near : side < 0 ? 16 : w - 16, top = h * (s.wide ? 0.14 : 0.32), drift = Math.sin(t * 1.1 + i * 2) * 5;
    c.textAlign = (s.wide ? side < 0 : side > 0) ? 'right' : 'left'; c.globalAlpha = 0.9 * seen; c.fillStyle = his ? '#FFE7C9' : '#E4DAFF'; c.shadowColor = 'rgba(21,17,43,.7)'; c.shadowBlur = 10;
    lines.forEach((l, n) => c.fillText(l, x + drift * 0.6, top + (s.ground - top) * high * 0.86 + drift + 10 * (1 - seen) + font * (n + 0.8)));
    c.shadowBlur = 0; c.globalAlpha = 1;
  };
  daily.forEach(([text, side, high, a, b, his], i) => put(text, side, high, i, during(t, a, b), his));
  // One thought comes back later, quieter. Healing isn't a straight line.
  thoughts.forEach(([text, side, high], i) => put(text, side, high, i, Math.max(during(t, 3.6 + i * 0.42, 10.9 + i * 0.12), i === 2 ? during(t, 25, 27, 0.7) * 0.4 : 0)));
}

const garden = [['daisy', 'joyful', 0.04, 0.62, 28], ['tulip', 'loved', 0.13, 0.8, 28.4], ['cosmos', 'content', 0.5, 0.62, 29], ['blossom', 'hopeful', 0.9, 0.9, 28.7], ['daisy', 'calm', 0.97, 0.6, 29.3]] as const;

export default function LeoFilm({ time }: { time: () => number }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), leo = useRef<HTMLDivElement>(null), mori = useRef<HTMLDivElement>(null), plants = useRef<HTMLDivElement>(null);
  const read = useRef(time);
  read.current = time;
  useEffect(() => {
    const el = box.current!, c = canvas.current!.getContext('2d')!;
    let frame = 0, w = 0, h = 0, ratio = 1, last = -1, gone = false, seen = false, idle = 0, fetched = false, before = 0;
    let anim: import('lottie-web').AnimationItem | undefined;
    const paint = (now: number) => {
      frame = requestAnimationFrame(paint);
      const t = Math.min(LENGTH, Math.max(0, read.current())), gap = Math.min(now - before, 50) / 1000;
      before = now;
      // At the very end he goes on breathing.
      idle = t >= LENGTH ? (idle + gap) % LOOP : 0;
      if (t === last && t < LENGTH) return;
      const s = shotAt(w, h, t);
      if (t !== last) {
        c.setTransform(ratio, 0, 0, ratio, 0, 0);
        draw(c, w, h, t);
        leo.current!.style.transform = `translate(${s.x}px, ${s.ground}px) scale(${s.scale}) translate(-320px, -${FLOOR}px)`;
        leo.current!.style.filter = `brightness(${(1 - track(t, [[2.4, 0], [5, 0.34], [10, 0.36], [11.8, 0.16], [14, 0.1], [17.2, 0.06], [18.4, 0.18], [19.6, 0.05], [21.6, 0.3], [25, 0.2], [29, 0]])).toFixed(3)})`;
        const near = ramp(t, 27.2, 29), m = s.scale * 330, e = shotAt(w, h, LENGTH);
        Object.assign(mori.current!.style, { opacity: String(ramp(t, 27.2, 28.1)), width: `${m}px`, transform: `translate(${s.moriX - m / 2 + (1 - near) * 60}px, ${e.at(0, 300)[1] - (1 - near) * 90}px)` });
        garden.forEach(([, , x, big, from], i) => {
          const f = plants.current!.children[i] as HTMLElement, tall = Math.min(h * 0.14, 130) * big;
          f.style.transform = `translate(${w * x - tall * 0.36}px, ${e.ground + 8 - tall}px) scale(${(tall / 120) * ramp(t, from, from + 1.3)})`;
        });
      }
      last = t;
      anim?.goToAndStop(Math.min((t + idle) * 60, (LENGTH + LOOP) * 60 - 1), true);
    };
    const size = new ResizeObserver(() => {
      w = el.clientWidth; h = el.clientHeight; ratio = Math.min(devicePixelRatio, 1.75); last = -1;
      canvas.current!.width = w * ratio; canvas.current!.height = h * ratio;
    });
    size.observe(el);
    document.fonts.load('italic 500 20px Cormorant').then(() => { last = -1; });
    const watch = new IntersectionObserver(async ([e]) => {
      if (e.isIntersecting && !seen) { seen = true; last = -1; frame = requestAnimationFrame(paint); } else if (!e.isIntersecting) { seen = false; cancelAnimationFrame(frame); }
      if (!e.isIntersecting || fetched) return;
      fetched = true;
      const lottie = (await import('lottie-web/build/player/lottie_light')).default;
      if (gone) return;
      anim = lottie.loadAnimation({ container: leo.current!, renderer: 'svg', loop: false, autoplay: false, path: withBase('/art/leo/journey.json') });
      anim.addEventListener('DOMLoaded', () => { last = -1; });
    }, { rootMargin: '300px' });
    watch.observe(el);
    return () => { gone = true; cancelAnimationFrame(frame); size.disconnect(); watch.disconnect(); anim?.destroy(); };
  }, []);
  return (
    <div ref={box} className="film" aria-hidden="true">
      <canvas ref={canvas} />
      <div ref={plants} className="film-garden grown">{garden.map(([type, m], i) => <div key={i}><Flower type={type} color={mood(m).color} size={120} seed={i} /></div>)}</div>
      <div ref={leo} className="film-leo" />
      <div ref={mori} className="film-mori"><Mori size="100%" /></div>
    </div>
  );
}
