import '@fontsource-variable/archivo-narrow';
import '@fontsource-variable/jost';
import './globals.css';
import type { ReactNode } from 'react';
import { BottomNav } from '../components/bottom-nav';
import { Footer } from '../components/footer';
import { Header } from '../components/header';
import { PageFrame } from '../components/page-frame';
import { Ticker } from '../components/ticker';
import { CartDrawer } from '../features/cart/cart-drawer';
import { StoreProvider } from '../features/session/store';

export const metadata = {
  title: 'Shagun Shopping',
  description: 'Genuine beauty, below MRP.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <a className="skip" href="#main">Skip to content</a>
          <Ticker />
          <Header />
          <main id="main"><PageFrame>{children}</PageFrame></main>
          <Footer />
          <BottomNav />
          <CartDrawer />
        </StoreProvider>
      </body>
    </html>
  );
}
