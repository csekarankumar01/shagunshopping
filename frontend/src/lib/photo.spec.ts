import { describe, expect, it } from 'vitest';
import { sized } from './photo';

describe('sized', () => {
  it('asks each photo service for a smaller copy', () => {
    expect(sized('https://cdn.shopify.com/a.jpg?v=1&width=1920&quality=60', 600)).toBe('https://cdn.shopify.com/a.jpg?v=1&width=600&quality=60');
    expect(sized('https://m.media-amazon.com/images/I/61+a._SL1500_.jpg', 600)).toBe('https://m.media-amazon.com/images/I/61+a._SL600_.jpg');
    expect(sized('https://res.cloudinary.com/x/image/upload/v1/a.webp', 600))
      .toBe('https://res.cloudinary.com/x/image/upload/c_limit,w_600,f_auto,q_auto/v1/a.webp');
  });
  it('never asks for more than the link already gives, and leaves other links alone', () => {
    expect(sized('https://m.media-amazon.com/images/I/a._SL500_.jpg', 600)).toBe('https://m.media-amazon.com/images/I/a._SL500_.jpg');
    expect(sized('/api/v1/uploads/a.png', 600)).toBe('/api/v1/uploads/a.png');
    expect(sized('https://res.cloudinary.com/x/image/upload/w_300/a.jpg', 600)).toBe('https://res.cloudinary.com/x/image/upload/w_300/a.jpg');
  });
});
