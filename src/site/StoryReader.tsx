import { ChevronLeft, ChevronRight, Volume2, VolumeX, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Book } from '../data/types';
import { useFile } from '../lib/files';
import { ActorArt, mood } from '../shared/art';
import { withBase } from '../lib/base';

/** A book, one page at a time, with Mori's recorded voice. */
export function StoryReader({ book, onClose }: { book: Book; onClose: () => void }) {
  const [n, setN] = useState(0);
  const [aloud, setAloud] = useState(true);
  const audio = useRef<HTMLAudioElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const page = book.pages[n], voice = useFile(page?.audio);
  const go = (d: number) => setN((v) => Math.min(book.pages.length - 1, Math.max(0, v + d)));
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (aloud && voice) a.play().catch((e: DOMException) => { if (e.name === 'NotAllowedError') setAloud(false); }); else a.pause();
  }, [aloud, voice]);
  if (!page) return null;
  return (
    <dialog ref={dialog} className="reader" style={{ '--c': mood(page.scene).color, '--d': mood(page.scene).deep } as React.CSSProperties} onClose={onClose}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }} aria-label={book.title}>
      <header>
        <div><strong>{book.title}</strong><span>Page {n + 1} of {book.pages.length}</span></div>
        {page.audio && <button className="round" onClick={() => setAloud(!aloud)} aria-pressed={aloud} aria-label={aloud ? 'Stop Mori reading' : 'Let Mori read'}>{aloud ? <Volume2 /> : <VolumeX />}</button>}
        <button className="round" onClick={() => dialog.current?.close()} aria-label="Close the book"><X /></button>
      </header>
      <AnimatePresence mode="wait">
        <motion.div key={n} className="reader-page" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
          <div className="reader-art grown" style={{ backgroundImage: `url(${withBase(`/art/scenes/${page.scene}.svg`)})` }}>{page.cast.map((a, i) => <ActorArt key={i} actor={a} />)}</div>
          <p>{page.text}</p>
        </motion.div>
      </AnimatePresence>
      <footer>
        <button className="round" onClick={() => go(-1)} disabled={!n} aria-label="Page before"><ChevronLeft /></button>
        <div className="reader-dots">{book.pages.map((_, i) => <i key={i} className={i <= n ? 'on' : ''} />)}</div>
        <button className="round" onClick={() => go(1)} disabled={n === book.pages.length - 1} aria-label="Next page"><ChevronRight /></button>
      </footer>
      {page.audio && <audio ref={audio} src={voice} onEnded={() => { if (aloud && n < book.pages.length - 1) setTimeout(() => go(1), 700); }} />}
    </dialog>
  );
}
