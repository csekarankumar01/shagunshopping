'use client';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Eyebrow } from '../../components/ui';
import { guides } from './content';

export function Guides() {
  const [open, setOpen] = useState(guides[0]!);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <section className="wrap journal">
      <div className="heading">
        <Eyebrow>Beauty &amp; Skincare Journal</Eyebrow>
        <h2>Editorial Guides &amp; Rituals</h2>
        <p className="muted">Expert beauty insights, seasonal regimens, and Ayurvedic rituals crafted by the Shagun editorial team.</p>
      </div>
      <div className="guides">
        {guides.map((g) => (
          <article key={g.title} className="card guide">
            <div className="guide-photo"><img src={g.image} alt="" loading="lazy" /><span>{g.topic}</span></div>
            <div className="guide-text">
              <p className="muted small">{g.author} • {g.minutes} min read</p>
              <h3>{g.title}</h3>
              <p className="muted small">{g.summary}</p>
              <button className="link" onClick={() => { setOpen(g); dialog.current?.showModal(); }}>
                Read full guide <ArrowRight size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>
      <dialog ref={dialog} className="guide-dialog" aria-label={open.title}>
        <h2>{open.title}</h2>
        <p className="muted small">By {open.author}</p>
        {open.body.map((line) => <p key={line}>{line}</p>)}
        <p className="row">
          <Link className="button" href={`/shop?category=${open.topic === 'Haircare' ? 'Haircare' : 'Skincare'}`}>Shop recommended collection</Link>
          <button className="button ghost" onClick={() => dialog.current?.close()}>Close guide</button>
        </p>
      </dialog>
    </section>
  );
}
