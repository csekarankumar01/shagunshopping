'use client';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Loading, Notice, Price } from '../../../components/ui';
import { ProductGrid } from '../../../features/catalog/product-card';
import { useStore } from '../../../features/session/store';
import type { ProductPage } from '../../../features/types';
import { errorText, useApi } from '../../../lib/api';

function Product() {
  const { slug } = useParams<{ slug: string }>();
  const wanted = useSearchParams().get('shade');
  const { data, error } = useApi<ProductPage>(`/products/${slug}`);
  const { setQty, qtyOf } = useStore();
  const [picked, setPicked] = useState('');
  const [message, setMessage] = useState<{ text: string; tone: 'good' | 'bad' } | null>(null);

  if (error) return <Notice>{error.message}</Notice>;
  if (!data) return <Loading />;
  const { product, variants, related } = data;
  const variant = variants.find((v) => v.id === (picked || wanted)) ?? variants.find((v) => v.available > 0) ?? variants[0];
  if (!variant) return <Notice>This product is not on sale.</Notice>;

  const add = () =>
    setQty(variant.id, qtyOf(variant.id) + 1).then(
      () => setMessage({ text: 'Added to your cart', tone: 'good' }),
      (e) => setMessage({ text: errorText(e), tone: 'bad' }),
    );

  return (
    <>
      <div className="split">
        <div className="shelf big">{product.image && <img src={product.image} alt={product.name} />}</div>
        <div className="stack">
          <p className="muted">{product.brand}</p>
          <h1>{product.name}</h1>
          <Price price={variant.price} mrp={variant.mrp} />
          <p>{product.description}</p>
          {product.skinTypes.length > 0 && <p>Suits {product.skinTypes.join(', ').toLowerCase()} skin.</p>}
          {variants.length > 1 && (
            <fieldset className="chips">
              <legend>Shade: <b>{variant.label}</b></legend>
              {variants.map((v) => (
                <button key={v.id} type="button" className="chip" aria-pressed={v.id === variant.id} onClick={() => { setPicked(v.id); setMessage(null); }}>
                  {v.shadeHex && <i style={{ background: v.shadeHex }} />}
                  {v.label}
                </button>
              ))}
            </fieldset>
          )}
          {variant.available > 0 ? (
            <>
              {variant.available <= 5 && <p className="low">Only {variant.available} left</p>}
              <button className="button" onClick={add} disabled={qtyOf(variant.id) >= Math.min(variant.available, 10)}>Add to cart</button>
            </>
          ) : <p className="low">Sold out</p>}
          <Notice tone={message?.tone}>{message?.text}</Notice>
        </div>
      </div>
      {related.length > 0 && (
        <section>
          <h2>Goes well with your routine</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </>
  );
}

export default function ProductPageRoute() {
  return <Suspense><Product /></Suspense>;
}
