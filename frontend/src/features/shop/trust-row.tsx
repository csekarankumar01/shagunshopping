import { Banknote, HandCoins, Phone, Truck } from 'lucide-react';
import { COD_LIMIT, FREE_DELIVERY } from './shop-info';

const points = [
  { icon: Truck, title: 'Free delivery', text: `From ${FREE_DELIVERY.online} paid online, or ${FREE_DELIVERY.cod} on cash on delivery.` },
  { icon: HandCoins, title: 'Cash on delivery', text: `On orders up to ${COD_LIMIT}, with no extra charge for paying in cash.` },
  { icon: Banknote, title: 'Pay how you like', text: 'UPI, cards, netbanking and wallets, handled securely by Razorpay.' },
  { icon: Phone, title: 'A real person answers', text: 'Call or WhatsApp the shop and family picks up.' },
];

export const TrustRow = () => (
  <ul className="wrap trust">
    {points.map(({ icon: Icon, title, text }) => <li key={title}><Icon size={30} strokeWidth={1.25} /><b>{title}</b><p>{text}</p></li>)}
  </ul>
);
