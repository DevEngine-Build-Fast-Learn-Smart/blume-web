import { useEffect, useState } from 'react';
import { calmMotion, Flower, Ghost, Mori, MOODS, mood } from '../shared/art';
import { withBase } from '../lib/base';

const faces = ['anxious', 'sad', 'unsure', 'calm', 'content', 'loved', 'hopeful', 'proud', 'joyful'];
const chat: [string, string][] = [['mori', 'Hi. You can tell me anything, or nothing at all.'], ['me', 'I keep thinking about tomorrow.'], ['mori', 'That sounds loud. Shall we take one slow breath first?'], ['me', 'Okay.']];

function Talk() {
  const [n, setN] = useState(calmMotion() ? chat.length : 1);
  useEffect(() => {
    if (calmMotion()) return;
    const t = setInterval(() => setN((v) => (v >= chat.length + 2 ? 1 : v + 1)), 1700);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="p-talk">
      <Mori size={120} speaking />
      {chat.slice(0, n).map(([who, text], i) => <p key={i} className={who}>{text}</p>)}
      {n < chat.length && <p className={`${chat[n][0]} dots`}><i /><i /><i /></p>}
    </div>
  );
}

function Breathe() {
  const [inhale, setIn] = useState(true);
  useEffect(() => { const t = setInterval(() => setIn((v) => !v), 4000); return () => clearInterval(t); }, []);
  return (
    <div className="p-breathe">
      <div className={`p-rings${inhale ? ' in' : ''}`}><i /><i /><i /><Ghost id="calm" size={110} /></div>
      <h4>{inhale ? 'Breathe in' : 'And slowly out'}</h4><small>Soft landing</small>
    </div>
  );
}

/** The app's screens, rebuilt small. `screen` picks which one is showing. */
export function PhoneDemo({ screen }: { screen: number }) {
  const screens = [
    <div className="p-reflect" key="r"><small>How are you, really?</small><h4>Any answer is a good one</h4>
      <div>{faces.map((f, i) => <span key={f} style={{ '--i': i } as React.CSSProperties}><Ghost id={f} size={62} live /><em>{mood(f).name}</em></span>)}</div></div>,
    <Talk key="t" />, <Breathe key="b" />,
    <div className="p-garden" key="g"><h4>Your garden</h4><small>Every feeling grows something</small>
      <div className="grown">{MOODS.map((m, i) => <Flower key={m.id} type={m.flower} color={m.color} size={i % 3 ? 84 : 98} seed={i} delay={i * 0.09} />)}</div></div>,
  ];
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-screen" data-screen={screen}><div className="phone-island" />
        <div key={screen} className="phone-view">{screens[screen]}</div>
        <nav>{['home', 'reflect', 'calm', 'garden'].map((n, i) => {
          const on = [1, -1, 2, 3][screen] === i;
          return <img key={n} src={withBase(`/art/nav/${n}_${on ? 'selected' : 'unselected'}.svg`)} alt="" />;
        })}</nav>
      </div>
    </div>
  );
}
