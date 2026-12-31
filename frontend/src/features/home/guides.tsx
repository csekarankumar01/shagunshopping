'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { guides } from './content';

export function Guides() {
  const [open, setOpen] = useState(guides[0]!);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <section className="rail">
      <div className="rail-head">
        <div>
          <h2>Editorial guides &amp; rituals</h2>
          <p className="muted">Beauty insights, seasonal regimens and Ayurvedic rituals from the Shagun editorial team.</p>
        </div>
      </div>
      <div className="guides">
        {guides.map((g) => (
          <article key={g.title} className="guide">
            <div className="guide-photo"><img src={g.image} alt="" loading="lazy" /><span>{g.topic}</span></div>
            <p className="muted small">{g.author} • {g.minutes} min read</p>
            <h3>{g.title}</h3>
            <p className="muted">{g.summary}</p>
            <button className="underline" aria-haspopup="dialog" aria-label={`Read full guide: ${g.title}`} onClick={() => { setOpen(g); dialog.current?.showModal(); }}>Read full guide</button>
          </article>
        ))}
      </div>
      <dialog ref={dialog} className="guide-dialog" aria-label={open.title} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
        <div>
          <img src={open.image} alt="" loading="lazy" />
          <h2>{open.title}</h2>
          <p className="muted small">By {open.author}</p>
          {open.body.map((line) => <p key={line}>{line}</p>)}
          <p className="row">
            <Link className="button dark" href={`/shop?category=${open.topic === 'Haircare' ? 'Haircare' : 'Skincare'}`}>Shop recommended collection</Link>
            <button className="button ghost" onClick={() => dialog.current?.close()}>Close guide</button>
          </p>
        </div>
      </dialog>
    </section>
  );
}
