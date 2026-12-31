'use client';
import { CATEGORIES, SKIN_TYPES } from '@shagun/shared';
import { useParams, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Field, Loading, Notice } from '../../../../components/ui';
import { api, errorText, useApi } from '../../../../lib/api';

type Line = { id?: string; label: string; shadeHex: string; barcode: string; mrp: string; price: string; openingStock: string };
type Saved = {
  name: string; brand: string; category: string; description: string; skinTypes: string[]; active: boolean;
  images: string[]; size: string; ingredients: string; howToUse: string; featured: boolean;
  variants: { id: string; label: string; shadeHex: string | null; barcode: string | null; mrp: number; price: number }[];
};
const blank: Line = { label: 'Standard', shadeHex: '', barcode: '', mrp: '', price: '', openingStock: '0' };

function Editor({ id, saved }: { id: string; saved: Saved | null }) {
  const router = useRouter();
  const [lines, setLines] = useState<Line[]>(
    saved?.variants.map((v) => ({
      id: v.id, label: v.label, shadeHex: v.shadeHex ?? '', barcode: v.barcode ?? '',
      mrp: String(v.mrp / 100), price: String(v.price / 100), openingStock: '',
    })) ?? [blank],
  );
  // One photo link per line: Cloudinary, the brand's own site, or an upload.
  const [links, setLinks] = useState(saved?.images.join('\n') ?? '');
  const images = links.split('\n').map((l) => l.trim()).filter(Boolean);
  const [error, setError] = useState('');
  const edit = (index: number, key: keyof Line, value: string) =>
    setLines((all) => all.map((l, i) => (i === index ? { ...l, [key]: value } : l)));

  async function upload(file?: File) {
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    await api<{ url: string }>('/owner/uploads', 'POST', body).then((r) => setLinks((all) => [all.trim(), r.url].filter(Boolean).join('\n')), (e) => setError(errorText(e)));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = {
      name: data.get('name'), brand: data.get('brand'), category: data.get('category'), description: data.get('description'),
      skinTypes: data.getAll('skin'), images, active: data.has('active'), featured: data.has('featured'),
      size: data.get('size'), ingredients: data.get('ingredients'), howToUse: data.get('howToUse'),
      variants: lines.map((l) => ({
        id: l.id, label: l.label, shadeHex: l.shadeHex || null, barcode: l.barcode || null,
        mrp: Math.round(Number(l.mrp) * 100), price: Math.round(Number(l.price) * 100),
        ...(l.id ? {} : { openingStock: Number(l.openingStock || 0) }),
      })),
    };
    try {
      await api(id === 'new' ? '/owner/products' : `/owner/products/${id}`, id === 'new' ? 'POST' : 'PUT', body);
      router.push('/owner/products');
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <form className="stack" onSubmit={save}>
      <h1>{saved ? 'Edit product' : 'Add a product'}</h1>
      <Field label="Name" name="name" defaultValue={saved?.name} />
      <Field label="Brand" name="brand" defaultValue={saved?.brand} />
      <label className="field">
        Category
        <select name="category" defaultValue={saved?.category}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
      </label>
      <label className="field">
        Description
        <textarea name="description" rows={3} defaultValue={saved?.description} />
      </label>
      <Field label="Size, for example 75 g" name="size" required={false} defaultValue={saved?.size} />
      <label className="field">
        Key ingredients
        <textarea name="ingredients" rows={2} defaultValue={saved?.ingredients} />
      </label>
      <label className="field">
        How to use
        <textarea name="howToUse" rows={3} defaultValue={saved?.howToUse} />
      </label>
      <fieldset className="row">
        <legend>Suits skin types</legend>
        {SKIN_TYPES.map((s) => <label key={s}><input type="checkbox" name="skin" value={s} defaultChecked={saved?.skinTypes.includes(s)} /> {s}</label>)}
      </fieldset>
      <label className="field">
        Photo links, one per line (the first is the main photo)
        <textarea rows={4} value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://res.cloudinary.com/…" />
      </label>
      <label className="field">
        Or upload a photo (JPG, PNG or WebP, under 3 MB)
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => upload(e.target.files?.[0])} />
      </label>
      <p className="row">{images.map((src) => <img key={src} className="preview" src={src} alt="" />)}</p>
      <h2>Sizes or shades</h2>
      {lines.map((l, i) => (
        <fieldset className="variant" key={l.id ?? i}>
          <Field label="Label" value={l.label} onChange={(e) => edit(i, 'label', e.target.value)} />
          <Field label="Shade colour" placeholder="#C2185B" pattern="#[0-9a-fA-F]{6}" required={false} value={l.shadeHex} onChange={(e) => edit(i, 'shadeHex', e.target.value)} />
          <Field label="Barcode" required={false} value={l.barcode} onChange={(e) => edit(i, 'barcode', e.target.value)} />
          <Field label="MRP (₹)" type="number" min={1} step="0.01" value={l.mrp} onChange={(e) => edit(i, 'mrp', e.target.value)} />
          <Field label="Our price (₹)" type="number" min={1} step="0.01" value={l.price} onChange={(e) => edit(i, 'price', e.target.value)} />
          {!l.id && <Field label="Stock now" type="number" min={0} value={l.openingStock} onChange={(e) => edit(i, 'openingStock', e.target.value)} />}
          {lines.length > 1 && <button type="button" className="link" onClick={() => setLines((all) => all.filter((_, n) => n !== i))}>Remove</button>}
        </fieldset>
      ))}
      <p><button type="button" className="button ghost" onClick={() => setLines((all) => [...all, { ...blank, label: '' }])}>Add a size or shade</button></p>
      <label><input type="checkbox" name="active" defaultChecked={saved?.active ?? true} /> Show in the shop</label>
      <label><input type="checkbox" name="featured" defaultChecked={saved?.featured} /> Show under Trending now</label>
      <Notice>{error}</Notice>
      <button className="button dark">Save product</button>
    </form>
  );
}

export default function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useApi<Saved>(id === 'new' ? null : `/owner/products/${id}`);
  if (error) return <Notice>{error.message}</Notice>;
  if (id !== 'new' && !data) return <Loading />;
  return <Editor id={id} saved={data ?? null} />;
}
