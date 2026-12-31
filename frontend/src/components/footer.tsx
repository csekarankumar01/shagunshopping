'use client';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ADDRESS, EMAIL, PHONES, SHOP_NAME, SHOP_YEARS, WHATSAPP } from '../features/shop/shop-info';

/** A list of links; on phones its heading opens and closes it. */
function Column({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="footer-column">
      <h2 className="desktop-only">{title}</h2>
      <button className="phone-only" aria-expanded={open} onClick={() => setOpen(!open)}>{title} <Plus size={18} /></button>
      <ul>{children}</ul>
    </div>
  );
}

export const Footer = () => (
  <footer className="footer">
    <div className="wrap footer-columns">
      <div>
        <p className="logo">Shagun<small>Shopping</small></p>
        <p>{SHOP_YEARS} years of genuine beauty from our Meerut counter. Every product is sourced from authorised distributors and sold below MRP.</p>
      </div>
      <Column title="Shop">
        <li><Link href="/shop">All products</Link></li>
        <li><Link href="/shop?featured=true">Trending</Link></li>
        {['Skincare', 'Haircare', 'Body Care'].map((c) => <li key={c}><Link href={`/shop?category=${encodeURIComponent(c)}`}>{c}</Link></li>)}
      </Column>
      <Column title="Info">
        <li><Link href="/about">Our story</Link></li>
        <li><Link href="/policies">Store policies</Link></li>
        <li><Link href="/orders">Your orders</Link></li>
        <li><Link href="/account">Your account</Link></li>
      </Column>
      <Column title="Reach us">
        <li>{ADDRESS}</li>
        {PHONES.map((p) => <li key={p}><a href={`tel:${p.replace(/\s/g, '')}`}>{p}</a></li>)}
        <li><a href={WHATSAPP} target="_blank" rel="noreferrer">Chat on WhatsApp</a></li>
        <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
      </Column>
    </div>
    <div className="wrap footer-base">
      <p>© {new Date().getFullYear()} {SHOP_NAME}. All products are 100% genuine. All sales are final, see our <Link href="/policies">store policies</Link>.</p>
      <p>Developed by <b>Karan Kumar</b> • <a href="mailto:cse.karankumar01@gmail.com">cse.karankumar01@gmail.com</a></p>
    </div>
  </footer>
);
