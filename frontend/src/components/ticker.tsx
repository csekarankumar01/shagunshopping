import { FREE_DELIVERY, SHOP_YEARS } from '../features/shop/shop-info';

const messages = [
  `Free delivery from ${FREE_DELIVERY.online} paid online`, '100% genuine, from authorised distributors',
  `${SHOP_YEARS} years at our Meerut counter`, 'Always at or below MRP', `Cash on delivery? Free from ${FREE_DELIVERY.cod}`,
];

export const Ticker = () => (
  <aside className="ticker no-print" aria-label="Shop news">
    <div>
      {[0, 1].map((copy) => (
        // The second copy only makes the loop seamless.
        <ul key={copy} aria-hidden={copy === 1}>{messages.map((m) => <li key={m}>{m}</li>)}</ul>
      ))}
    </div>
  </aside>
);
