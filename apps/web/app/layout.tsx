import { SessionProvider } from '@choviet/ui';
import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import type { ReactNode } from 'react';
import { Header } from '@/components/header';
import { SearchForm } from '@/components/search-form';
import './globals.css';

const font = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '600', '700'],
  variable: '--font-be-vietnam-pro',
});

export const metadata: Metadata = {
  title: { default: 'Chợ Việt', template: '%s · Chợ Việt' },
  description: 'Sàn mua bán của các Shop Việt.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={font.variable}>
      <body>
        <SessionProvider>
          <Header search={<SearchForm />} />
          <main>{children}</main>
        </SessionProvider>
      </body>
    </html>
  );
}
