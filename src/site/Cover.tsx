import type { CSSProperties } from 'react';
import type { Book } from '../data/types';
import { useFile } from '../lib/files';
import { ActorArt, mood } from '../shared/art';
import { withBase } from '../lib/base';

export function Cover({ book }: { book: Book }) {
  const img = useFile(book.coverImage), m = mood(book.coverMood);
  return (
    <span className="cover grown" style={{ '--c': m.color, '--deep': m.deep, backgroundImage: img ? `url(${img})` : `url(${withBase(`/art/scenes/${book.coverMood}.svg`)})` } as CSSProperties}>
      {!img && <ActorArt actor={book.cover} scale={0.86} />}<b>{book.title}</b>
    </span>
  );
}
