import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--archivo' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'https://rusk-kitchen.vercel.app'),
  title: { default: 'Rusk: cook what’s about to go', template: '%s | Rusk' },
  description: 'Rusk knows how long your food keeps and picks a dinner that uses it in time. Free, with no account.',
  appleWebApp: { capable: true, title: 'Rusk', statusBarStyle: 'default' },
  openGraph: { siteName: 'Rusk', type: 'website' },
};

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#eef1f2' }, { media: '(prefers-color-scheme: dark)', color: '#101315' }],
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={archivo.variable}><body>{children}</body></html>;
}
