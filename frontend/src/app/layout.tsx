import '@fontsource-variable/archivo';
import '@fontsource-variable/manrope';
import './globals.css';
import type { ReactNode } from 'react';
import { BottomNav } from '../components/bottom-nav';
import { Footer } from '../components/footer';
import { Header } from '../components/header';
import { PageFrame } from '../components/page-frame';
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
          <Header />
          <main><PageFrame>{children}</PageFrame></main>
          <Footer />
          <BottomNav />
        </StoreProvider>
      </body>
    </html>
  );
}
