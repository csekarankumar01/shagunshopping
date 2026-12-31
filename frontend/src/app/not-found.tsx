import Link from 'next/link';

export default function NotFound() {
  return (
    <div>
      <div className="card empty">
        <h1>Page not found</h1>
        <Link className="button" href="/shop">Back to shop</Link>
      </div>
    </div>
  );
}
