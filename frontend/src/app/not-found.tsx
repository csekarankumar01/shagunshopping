import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="empty">
      <h1>That page is not on the shelf</h1>
      <Link className="button" href="/shop">Browse the shop</Link>
    </div>
  );
}
