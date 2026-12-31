import Link from 'next/link';
import { Eyebrow } from './ui';
import { ADDRESS, EMAIL, PHONES, SHOP_NAME, SHOP_YEARS, WHATSAPP } from '../features/shop/shop-info';

export const Footer = () => (
  <footer className="footer">
    <div className="wrap footer-columns">
      <div>
        <p className="footer-name">{SHOP_NAME}</p>
        <p className="muted">{SHOP_YEARS} years of genuine beauty from our Meerut counter — every product sourced from authorised distributors and sold below MRP.</p>
      </div>
      <div>
        <Eyebrow>Explore</Eyebrow>
        <ul>
          <li><Link href="/shop">All products</Link></li>
          <li><Link href="/shop?category=Skincare">Skincare</Link></li>
          <li><Link href="/shop?category=Makeup">Makeup</Link></li>
          <li><Link href="/about">Our story</Link></li>
          <li><Link href="/policies">Store policies</Link></li>
        </ul>
      </div>
      <div>
        <Eyebrow>Reach us</Eyebrow>
        <ul className="muted">
          <li>{ADDRESS}</li>
          {PHONES.map((p) => <li key={p}><a href={`tel:${p.replace(/\s/g, '')}`}>{p}</a></li>)}
          <li><a href={WHATSAPP} target="_blank" rel="noreferrer" className="whatsapp">Chat on WhatsApp</a></li>
          <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
        </ul>
      </div>
    </div>
    <div className="footer-base">
      <div className="wrap">
        <p>© {new Date().getFullYear()} {SHOP_NAME}. All products are 100% genuine. All sales are final — see our <Link href="/policies">store policies</Link>.</p>
        <p>Developed by <b>Karan Kumar</b> • <a href="mailto:cse.karankumar01@gmail.com">cse.karankumar01@gmail.com</a></p>
      </div>
    </div>
  </footer>
);
