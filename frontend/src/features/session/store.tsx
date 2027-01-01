'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, SIGNED_OUT } from '../../lib/api';
import { readGuestCart, withLine, writeGuestCart } from '../cart/guest-cart';
import type { CartView, User } from '../types';

type Store = {
  ready: boolean;
  user: User | null;
  cart: CartView | null;
  setQty(variantId: string, qty: number): Promise<void>;
  qtyOf(variantId: string): number;
  /** Puts more of an item in the bag, up to ten, and shows the bag. */
  add(variantId: string, qty: number): Promise<void>;
  cartOpen: boolean;
  openCart(): void;
  closeCart(): void;
  refreshCart(): Promise<void>;
  signedIn(user: User): Promise<void>;
  signOut(): Promise<void>;
};

const Context = createContext<Store | null>(null);

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('useStore needs StoreProvider');
  return store;
}

const guestView = () => api<CartView>('/cart/preview', 'POST', { items: readGuestCart() });

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartView | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const load = useCallback(async (current: User | null) => {
    setCart(await (current ? api<CartView>('/cart') : guestView()));
  }, []);

  useEffect(() => {
    api<{ user: User | null }>('/auth/me')
      .then(async ({ user }) => {
        setUser(user);
        await load(user);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, [load]);

  useEffect(() => {
    const expired = () => {
      setUser(null);
      load(null).catch(() => {});
    };
    window.addEventListener(SIGNED_OUT, expired);
    return () => window.removeEventListener(SIGNED_OUT, expired);
  }, [load]);

  const store: Store = {
    ready,
    user,
    cart,
    qtyOf: (id) => cart?.items.find((i) => i.variantId === id)?.qty ?? 0,
    cartOpen,
    openCart: () => setCartOpen(true),
    closeCart,
    async add(variantId, qty) {
      await store.setQty(variantId, Math.min(10, store.qtyOf(variantId) + qty));
      setCartOpen(true);
    },
    refreshCart: () => load(user),
    async setQty(variantId, qty) {
      if (user) return setCart(await api<CartView>('/cart', 'PUT', { variantId, qty }));
      writeGuestCart(withLine(readGuestCart(), variantId, qty));
      setCart(await guestView());
    },
    async signedIn(next) {
      const items = readGuestCart();
      setUser(next);
      setCart(await (items.length ? api<CartView>('/cart/merge', 'POST', { items }) : api<CartView>('/cart')));
      writeGuestCart([]);
    },
    async signOut() {
      await api('/auth/logout', 'POST');
      setUser(null);
      await load(null);
    },
  };
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
