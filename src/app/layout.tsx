import type { Metadata, Viewport } from 'next';
import { Commissioner } from 'next/font/google';
import type { ReactNode } from 'react';
import { siteUrl } from '@/server/site';
import './globals.css';

const commissioner = Commissioner({ subsets: ['latin'], axes: ['FLAR'], variable: '--commissioner' });

// Runs before the first paint, so the page never flashes in another day's color.
const wearToday = 'document.documentElement.dataset.today=(new Date().getDay()+6)%7';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Rusk: cook what’s about to go', template: '%s | Rusk' },
  description: 'Rusk knows how long your food keeps and picks a dinner that uses it in time. Free, with no account.',
  appleWebApp: { capable: true, title: 'Rusk', statusBarStyle: 'default' },
  openGraph: { siteName: 'Rusk', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#eef1f2' }, { media: '(prefers-color-scheme: dark)', color: '#101315' }],
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={commissioner.variable} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: wearToday }} /></head><body>{children}</body></html>;
}
