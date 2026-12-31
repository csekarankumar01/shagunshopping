'use client';
import { useState } from 'react';
import { sized } from '../lib/photo';

type Props = { src: string | null; alt?: string; width?: number; name: string; className?: string; eager?: boolean };

/** A product photo. Photos live on other websites, so when one does not load the name stands in for it. */
export function Photo({ src, alt = '', width = 700, name, className, eager }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return <span className={`no-photo ${className ?? ''}`}>{name}</span>;
  return <img className={className} src={sized(src, width)} alt={alt} loading={eager ? 'eager' : 'lazy'} onError={() => setFailed(src)} />;
}
