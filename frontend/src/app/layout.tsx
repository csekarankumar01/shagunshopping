import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/hind/400.css';
import '@fontsource/hind/600.css';
import './globals.css';
import type { ReactNode } from 'react';
import { Header } from '../components/header';
import { StoreProvider } from '../features/session/store';

export const metadata = {
  title: 'ShagunShopping',
  description: 'Genuine cosmetics from a Meerut shop, below MRP.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <Header />
          <main className="wrap">{children}</main>
          <footer className="footer">
            <div className="wrap">
              <p>ShagunShopping, Meerut. A demonstration shop: the products are invented and no real money moves.</p>
              <a href="/status">System status</a>
            </div>
          </footer>
        </StoreProvider>
      </body>
    </html>
  );
}
