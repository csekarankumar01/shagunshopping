'use client';
import { BadgeCheck, HandCoins, Tag, Truck } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Loading, Notice, Price } from '../../../components/ui';
import { Tabs } from '../../../components/tabs';
import { Gallery } from '../../../features/catalog/gallery';
import { ProductRail } from '../../../features/catalog/product-rail';
import { Quantity } from '../../../features/catalog/quantity';
import { useStore } from '../../../features/session/store';
import { COD_LIMIT, DELIVERY_FEE, FREE_DELIVERY } from '../../../features/shop/shop-info';
import type { ProductPage } from '../../../features/types';
import { errorText, useApi } from '../../../lib/api';

const trust = [
  { icon: BadgeCheck, text: '100% genuine' }, { icon: Tag, text: 'Never above MRP' },
  { icon: Truck, text: `Free delivery from ${FREE_DELIVERY.online} online` }, { icon: HandCoins, text: `Cash on delivery to ${COD_LIMIT}` },
];

function Product({ data }: { data: ProductPage }) {
  const { product, variants, related } = data;
  const { setQty, qtyOf, add } = useStore();
  const router = useRouter();
  const [picked, setPicked] = useState('');
  const [wanted, setWanted] = useState(1);
  const [error, setError] = useState('');
  const [buttonsSeen, setButtonsSeen] = useState(true);
  const buttons = useRef<HTMLDivElement>(null);
  const variant = variants.find((v) => v.id === picked) ?? variants.find((v) => v.available > 0) ?? variants[0];

  // The bar at the bottom of a phone appears once the main buttons are out of sight.
  useEffect(() => {
    if (!buttons.current) return;
    const watch = new IntersectionObserver(([entry]) => setButtonsSeen(entry!.isIntersecting));
    watch.observe(buttons.current);
    return () => watch.disconnect();
  }, []);

  if (!variant) return <Notice>This product is not on sale.</Notice>;
  const inBag = qtyOf(variant.id);
  const max = Math.min(10, variant.available);
  const room = max - inBag;
  const more = Math.max(1, Math.min(wanted, room));
  const run = (work: Promise<void>, done?: () => void) => work.then(() => { setError(''); done?.(); }, (e) => setError(errorText(e)));
  const addToBag = () => run(add(variant.id, more), () => setWanted(1));
  const addLabel = room > 0 ? 'Add to bag' : 'All we have is in your bag';

  const tabs = [
    { title: 'About', body: product.description }, { title: 'Key ingredients', body: product.ingredients }, { title: 'How to use', body: product.howToUse },
    {
      title: 'Delivery & returns',
      body: <>Sent from our Meerut store within 1–2 working days. Delivery is {DELIVERY_FEE}, free from {FREE_DELIVERY.online} paid online or {FREE_DELIVERY.cod} on cash on delivery. Beauty products cannot be returned once delivered; if anything is wrong or damaged, tell us within 48 hours. <Link href="/policies">Store policies</Link></>,
    },
  ].filter((t) => t.body);

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <Link href={`/shop?category=${encodeURIComponent(product.category)}`}>{product.category}</Link> / {product.name}
      </nav>
      <div className="product">
        <Gallery images={product.images} name={product.name} />
        <div className="buy">
          <Link className="brand" href={`/shop?brand=${encodeURIComponent(product.brand)}`}>{product.brand}</Link>
          <h1>{product.name}</h1>
          <Price price={variant.price} mrp={variant.mrp} large />
          <p className="muted small">Inclusive of all taxes</p>

          {variants.length > 1 ? (
            <fieldset className="options">
              <legend>Option: <span>{variant.label}</span></legend>
              {variants.map((v) => (
                <button key={v.id} type="button" aria-pressed={v.id === variant.id} className={v.available > 0 ? '' : 'gone'} onClick={() => { setPicked(v.id); setWanted(1); }}>
                  {v.shadeHex && <i style={{ background: v.shadeHex }} />}{v.label}
                </button>
              ))}
            </fieldset>
          ) : product.size && <p className="size">Size: <b>{product.size}</b></p>}

          <p className={variant.available <= 0 ? 'muted' : variant.available <= 5 ? 'low' : 'in-stock'}>
            {variant.available <= 0 ? 'Out of stock' : variant.available <= 5 ? `Only ${variant.available} left` : 'In stock'}
            {inBag > 0 && `, ${inBag} in your bag`}
          </p>
          <div ref={buttons} className="buy-buttons">
            {variant.available > 0 && (
              <>
                <Quantity qty={more} min={1} max={Math.max(1, room)} name={product.name} onChange={setWanted} />
                <button className="button ghost big" disabled={room <= 0} onClick={addToBag}>{addLabel}</button>
                <button className="button dark big" onClick={() => run(setQty(variant.id, Math.min(max, Math.max(inBag, wanted))), () => router.push('/checkout'))}>Buy now</button>
              </>
            )}
          </div>
          <Notice>{error}</Notice>
          <ul className="trust-panel">{trust.map(({ icon: Icon, text }) => <li key={text}><span><Icon size={20} strokeWidth={1.5} /></span>{text}</li>)}</ul>
          <Tabs label="Product details" tabs={tabs} />
        </div>
      </div>
      <ProductRail title="You may also like" text={`More from ${product.category.toLowerCase()}`} products={related} />
      {variant.available > 0 && (
        <div className={buttonsSeen ? 'buy-bar' : 'buy-bar on'} inert={buttonsSeen}>
          <span><b>{product.name}</b><Price price={variant.price} mrp={variant.mrp} /></span>
          <button className="button dark" disabled={room <= 0} onClick={addToBag}>{room > 0 ? 'Add to bag' : 'In your bag'}</button>
        </div>
      )}
    </>
  );
}

export default function ProductRoute() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error } = useApi<ProductPage>(`/products/${slug}`);
  if (error) return <Notice>{error.message}</Notice>;
  return data ? <Product key={data.product.id} data={data} /> : <Loading />;
}
