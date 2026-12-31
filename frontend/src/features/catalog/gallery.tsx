'use client';
import { useState } from 'react';
import { Photo } from '../../components/photo';

/** Side by side on a computer; one at a time, swiped, on a phone. */
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [at, setAt] = useState(0);
  const all = images.length ? images : [''];
  return (
    <div className="gallery">
      <div
        className={all.length % 2 ? 'gallery-row odd' : 'gallery-row'} role="group" aria-label={`Photos of ${name}`} tabIndex={all.length > 1 ? 0 : undefined}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {all.map((src, i) => <Photo key={src} src={src} width={1100} name={name} alt={i ? `${name}, photo ${i + 1}` : name} eager={i === 0} />)}
      </div>
      {all.length > 1 && <p className="gallery-dots" aria-hidden>{all.map((src, i) => <i key={src} className={i === at ? 'on' : ''} />)}</p>}
    </div>
  );
}
