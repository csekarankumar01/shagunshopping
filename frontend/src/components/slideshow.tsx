'use client';
import { Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Photo } from './photo';

export type Slide = { image: string; eyebrow: string; title: string; href: string; action: string; product?: boolean; /** The picture sits beside the words, not behind them. */ framed?: boolean; /** Short reasons to buy, shown on wider screens. */ points?: string[] };
type Props = { slides: Slide[]; label: string; lead?: boolean };

/** Full-width banners that change by themselves until paused. `lead` marks the page's main banner. */
export function Slideshow({ slides, label, lead }: Props) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const touch = useRef<number | null>(null);
  const go = (to: number) => setAt((to + slides.length) % slides.length);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
  }, []);
  useEffect(() => {
    if (!playing || held || slides.length < 2) return;
    const timer = setTimeout(() => setAt((at + 1) % slides.length), 6000);
    return () => clearTimeout(timer);
  }, [at, playing, held, slides.length]);

  return (
    <section
      className={lead ? 'slides lead' : 'slides'} aria-roledescription="carousel" aria-label={label}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
      onTouchStart={(e) => { touch.current = e.touches[0]!.clientX; }}
      onTouchEnd={(e) => {
        const moved = e.changedTouches[0]!.clientX - (touch.current ?? 0);
        if (Math.abs(moved) > 50) go(at + (moved < 0 ? 1 : -1));
      }}
    >
      {slides.map((s, i) => {
        const Title = lead && i === 0 ? 'h1' : 'h2';
        return (
          <div key={s.title} className={`slide${s.product ? ' product-slide' : ''}${s.framed ? ' framed-slide' : ''}${i === at ? ' on' : ''}`} inert={i !== at}>
            {s.product && <Photo className="backdrop" src={s.image} width={200} name="" />}
            {s.product ? <Photo className="slide-photo" src={s.image} width={1100} name={s.title} />
              : <img className="slide-photo" src={s.image} alt="" fetchPriority={lead && i === 0 ? 'high' : 'auto'} />}
            <div className="slide-text">
              <p className="slide-eyebrow">{s.eyebrow}</p>
              <Title>{s.title}</Title>
              <Link href={s.href} className="button white">{s.action}</Link>
              {s.points && <ul className="slide-points">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>}
            </div>
          </div>
        );
      })}
      {slides.length > 1 && (
        <div className="slide-controls">
          {slides.map((s, i) => (
            <button key={s.title} type="button" className="dot" aria-label={`Banner ${i + 1} of ${slides.length}`} aria-current={i === at} onClick={() => go(i)} />
          ))}
          <button type="button" className="play" aria-label={playing ? 'Pause banners' : 'Play banners'} onClick={() => setPlaying(!playing)}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
        </div>
      )}
    </section>
  );
}
