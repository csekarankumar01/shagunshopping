import { ArrowRight, BadgeCheck, HeartHandshake, Phone, Store } from 'lucide-react';
import Link from 'next/link';
import { ADDRESS, EMAIL, PHONES, SHOP_NAME, SHOP_YEARS } from '../../features/shop/shop-info';

export default function About() {
  const facts = [
    { icon: Store, title: 'Est. 2000', text: `${SHOP_YEARS} years of serving Meerut from our counter on Rohta Road.` },
    { icon: BadgeCheck, title: '100% genuine', text: 'Sourced only from authorised brand distributors, with invoices to prove it.' },
    { icon: HeartHandshake, title: 'Family-run', text: 'A real shop with real people who answer the phone and stand by every sale.' },
  ];
  return (
    <div className="article">
      <img className="article-photo" src="/shagun_storefront.jpg" alt="The Shagun shop front in Meerut" />
      <p className="brand">Our story</p>
      <h1>{SHOP_YEARS} successful years, <em>one promise.</em></h1>
      <p>{SHOP_NAME} began in 2000 as a small beauty counter on Rohta Road, Meerut. {SHOP_YEARS} years later, we&apos;re still a family-run shop — the kind where regulars are greeted by name, where we remember which cream suited your skin, and where three generations of the same families keep coming back. This website simply brings that counter to your doorstep.</p>
      <p>In {SHOP_YEARS} years we&apos;ve built something that can&apos;t be shortcut: direct relationships with the authorised distributors of 15+ brands. Every tube, jar and bottle we sell comes through official channels with proper invoices — that&apos;s how we guarantee 100% genuine products, and it&apos;s also how we can price everything below MRP. No middlemen, no grey-market stock, no compromises.</p>
      <p>We&apos;re not a faceless marketplace. If something about your order isn&apos;t right, you call us and a real person — usually family — picks up and sorts it out. That&apos;s how we&apos;ve done business since 2000, and going online doesn&apos;t change it.</p>
      <ul className="facts">
        {facts.map(({ icon: Icon, title, text }) => (
          <li key={title}><Icon size={22} /><b>{title}</b><p>{text}</p></li>
        ))}
      </ul>
      <div className="visit">
        <div>
          <h2>Visit us or say hello</h2>
          <p>{ADDRESS}</p>
          <p>{PHONES.join(' · ')} · {EMAIL}</p>
        </div>
        <a className="button dark" href={`tel:${PHONES[0]!.replace(/\s/g, '')}`}><Phone size={14} /> Call the shop</a>
      </div>
      <p>Ready to shop? <Link href="/shop">Browse the full catalogue <ArrowRight size={14} /></Link></p>
    </div>
  );
}
