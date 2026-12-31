/** The same photo at about `width` pixels, for the photo services the catalogue links to. */
export function sized(src: string, width: number) {
  const smaller = (found: string, before: string, size: string) => (Number(size) > width ? before + width : found);
  if (src.includes('media-amazon.com')) return src.replace(/(\._S[LX])(\d+)/, smaller);
  if (/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/v\d+\//.test(src)) {
    return src.replace('/upload/', `/upload/c_limit,w_${width},f_auto,q_auto/`);
  }
  return src.startsWith('https://') ? src.replace(/([?&]width=)(\d+)/, smaller) : src;
}
