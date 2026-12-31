'use client';
import { BadgeCheck, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Eyebrow, Loading, Notice, Price } from '../../../components/ui';
import { ProductGrid } from '../../../features/catalog/product-card';
import { Quantity } from '../../../features/catalog/quantity';
import { useStore } from '../../../features/session/store';
import type { ProductPage } from '../../../features/types';
import { errorText, useApi } from '../../../lib/api';

function Product({ data }: { data: ProductPage }) {
  const { product, variants, related } = data;
  const { setQty, qtyOf } = useStore();
  const router = useRouter();
  const [picked, setPicked] = useState('');
  const [wanted, setWanted] = useState(1);
  const [photo, setPhoto] = useState(0);
  const [message, setMessage] = useState<{ text: string; tone: 'good' | 'bad' } | null>(null);
  const variant = variants.find((v) => v.id === picked) ?? variants.find((v) => v.available > 0) ?? variants[0];
  if (!variant) return <Notice>This product is not on sale.</Notice>;

  const inCart = qtyOf(variant.id);
  const max = Math.min(10, variant.available);
  const put = (qty: number, done?: () => void) =>
    setQty(variant.id, qty).then(
      () => { setMessage(null); done?.(); },
      (e) => setMessage({ text: errorText(e), tone: 'bad' }),
    );
  const sections = [['About this product', product.description], ['Key ingredients', product.ingredients], ['How to use', product.howToUse]];

  return (
    <div>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/shop">Shop</Link> / <Link href={`/shop?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
      </nav>
      <div className="split">
        <div>
          <div className="card photo">{product.images[photo] && <img src={product.images[photo]} alt={product.name} />}</div>
          {product.images.length > 1 && (
            <div className="thumbs">
              {product.images.map((src, i) => (
                <button key={src} aria-label={`View image ${i + 1}`} aria-pressed={i === photo} onClick={() => setPhoto(i)}>
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="stack">
          <Link className="eyebrow" href={`/shop?brand=${encodeURIComponent(product.brand)}`}>{product.brand}</Link>
          <h1>{product.name}</h1>
          {product.size && <span className="pill soft">{product.size}</span>}
          <div>
            <Price price={variant.price} mrp={variant.mrp} large />
            <p className="muted small">MRP inclusive of all taxes</p>
          </div>
          {variants.length > 1 && (
            <div className="chips">
              {variants.map((v) => <button key={v.id} className="chip" aria-pressed={v.id === variant.id} onClick={() => setPicked(v.id)}>{v.label}</button>)}
            </div>
          )}
          <p className={variant.available <= 0 ? 'muted' : variant.available <= 5 ? 'low' : 'in-stock'}>
            {variant.available <= 0 ? 'Out of stock' : variant.available <= 5 ? `Only ${variant.available} left` : 'In stock'}
          </p>
          {variant.available > 0 && (
            <div className="row">
              {inCart > 0 ? <Quantity qty={inCart} max={max} name={product.name} onChange={(q) => put(q)} /> : (
                <>
                  <Quantity qty={wanted} min={1} max={max} name={product.name} onChange={setWanted} />
                  <button className="button" onClick={() => put(wanted, () => setMessage({ text: 'Added to bag', tone: 'good' }))}>
                    <ShoppingBag size={16} /> Add to bag
                  </button>
                </>
              )}
              <button className="button ghost" onClick={() => put(inCart || wanted, () => router.push('/checkout'))}>Buy now</button>
            </div>
          )}
          <Notice tone={message?.tone}>{message?.text}</Notice>
          <p className="genuine"><BadgeCheck size={16} /> 100% genuine — sourced from authorised distributors</p>
          {sections.map(([title, text]) => text && (
            <div key={title}><Eyebrow>{title}</Eyebrow><p className="muted">{text}</p></div>
          ))}
        </div>
      </div>
      {related.length > 0 && (
        <section>
          <h2>You may also like</h2>
          <ProductGrid products={related} row />
        </section>
      )}
    </div>
  );
}

export default function ProductRoute() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error } = useApi<ProductPage>(`/products/${slug}`);
  if (error) return <Notice>{error.message}</Notice>;
  return data ? <Product key={data.product.id} data={data} /> : <Loading />;
}
