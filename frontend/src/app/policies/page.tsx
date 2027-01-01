import { ADDRESS, EMAIL, PHONES, SHOP_NAME, SHOP_YEARS, WHATSAPP } from '../../features/shop/shop-info';

const sections: [string, string[]][] = [
  ['100% genuine, always below MRP', [
    'Every product is sourced directly from authorised brand distributors — never from grey-market resellers. Products ship factory-sealed, and our selling price is always at or below the MRP printed on the pack. All prices are inclusive of all taxes.',
    `If you'd ever like proof of sourcing for a product, call us — we're happy to show distributor billing. That transparency is how a shop survives ${SHOP_YEARS} years.`,
  ]],
  ['Payments', [
    'Pay online via UPI, debit/credit cards, netbanking and wallets, processed securely by Razorpay. We never see or store your card or UPI details.',
    'Cash on Delivery is available on orders up to ₹2,500 — there is no cash handling fee, though free delivery starts at a higher amount than when you pay online (see below). Please keep the exact amount ready — our delivery partners collect payment at your door.',
  ]],
  ['Shipping & delivery', [
    'Orders are packed at our Meerut store and dispatched within 1–2 working days. Delivery typically takes 2–7 days depending on your location. Orders within Meerut city usually arrive the same or next day.',
    'Shipping is free above ₹1,199 on prepaid orders and above ₹1,499 on Cash on Delivery. Below those, a flat ₹49 shipping fee applies — shown clearly at checkout before you pay, never after.',
  ]],
  ['Cancellations, refunds & returns', [
    'You can cancel an order from My Orders any time before it ships. For prepaid orders, refunds are issued to the original payment method within 5–7 working days of cancellation.',
    'Because cosmetics are personal-care products, all sales are final once delivered — we cannot restock opened or returned beauty products, and we believe you\'d want it no other way for products you put on your skin.',
    `That said: if anything about your order is wrong or damaged, contact us within 48 hours of delivery and a real person will make it right — that's a ${SHOP_YEARS}-year-old promise.`,
  ]],
  ['Invoices', ['A printable invoice is available for every order — open any order under My Orders and tap Invoice to view, print or save it as a PDF.']],
];

export default function Policies() {
  return (
    <div className="article">
      <h1>Store policies</h1>
      <p><b>Clear, fair and written for humans.</b></p>
      <p>{SHOP_NAME} has served customers from our Meerut counter for {SHOP_YEARS} years. These are the same straightforward terms we&apos;ve always worked by — now written down for our online store.</p>
      {sections.map(([title, lines]) => (
        <section key={title}>
          <h2>{title}</h2>
          {lines.map((l) => <p key={l}>{l}</p>)}
        </section>
      ))}
      <h2>Talk to us</h2>
      <p>{ADDRESS}<br />{PHONES.join(' · ')}<br /><a href={WHATSAPP}>WhatsApp us</a> · <a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
    </div>
  );
}
