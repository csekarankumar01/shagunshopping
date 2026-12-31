/** Only ever continue to a page on this website after signing in. */
export function safeNext(raw: string | null): string {
  const here = 'http://shop.invalid';
  if (!raw?.startsWith('/')) return '/';
  // Parse it the way the browser will, then check it stayed here.
  const url = new URL(raw, here);
  // A path starting with two slashes would be read as another website.
  return url.origin === here && !url.pathname.startsWith('//') ? url.pathname + url.search : '/';
}
