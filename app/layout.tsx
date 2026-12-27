import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Inter, JetBrains_Mono } from 'next/font/google';
import Script from 'next/script';
import WorkspaceProvider from '@/components/WorkspaceProvider';
import HudChrome from '@/components/HudChrome';
import SuperAdminDrawer from '@/components/SuperAdminDrawer';
import { SITE_URL } from '@/src/generated/catalog';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Pixel-Kit — Liquid Glass Component & Template Workspace',
    template: '%s | Pixel-Kit',
  },
  description:
    'Interactive React components, WebGL2 shaders, and responsive website templates with live prop controls, AI prompts, and client-side ZIP export.',
  openGraph: {
    title: 'Pixel-Kit — Liquid Glass Component & Template Workspace',
    description:
      'Explore live shaders, animated React components, and modular starter templates in a spatial workbench.',
    type: 'website',
  },
  icons: { icon: '/mark.svg' },
};

const BOOT_SCRIPT = `
try {
  var t = localStorage.getItem('pk-theme');
  var valid = ['midnight-sapphire', 'glacier-mist', 'obsidian-mono'];
  if (t && valid.indexOf(t) !== -1) {
    document.documentElement.dataset.theme = t;
  } else {
    document.documentElement.dataset.theme = 'midnight-sapphire';
  }
} catch (e) {
  document.documentElement.dataset.theme = 'midnight-sapphire';
}
`.trim();

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="midnight-sapphire"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <Script id="pk-theme-boot" strategy="beforeInteractive">
          {BOOT_SCRIPT}
        </Script>
        <WorkspaceProvider>
          <HudChrome />
          {children}
          <SuperAdminDrawer />
        </WorkspaceProvider>
      </body>
    </html>
  );
}
