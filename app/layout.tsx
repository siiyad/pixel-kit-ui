import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Archivo, IBM_Plex_Mono } from 'next/font/google';
import Script from 'next/script';
import Nav from '@/components/Nav';
import SuperAdminDrawer from '@/components/SuperAdminDrawer';
import { SITE_URL } from '@/src/generated/catalog';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo', display: 'swap' });
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Pixel Kit — Verified React Components & Templates',
    template: '%s | Pixel Kit',
  },
  description:
    'Verified animated React components and standalone starter templates synced automatically from pixel-kit-factory.',
  openGraph: {
    title: 'Pixel Kit — Verified React Components & Templates',
    description:
      'GPU-accelerated React components and starter templates built with 4-variant shadcn registry endpoints.',
    type: 'website',
  },
  icons: { icon: '/mark.svg' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${archivo.variable} ${plexMono.variable}`}
    >
      <body>
        <Script id="theme-boot" strategy="beforeInteractive">
          {`try{if(localStorage.getItem('pk-theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}`}
        </Script>
        <Nav />
        {children}
        <SuperAdminDrawer />
      </body>
    </html>
  );
}
