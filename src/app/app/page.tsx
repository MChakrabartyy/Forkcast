import type { Metadata } from 'next';
import { App } from '@/client/app';

export const metadata: Metadata = { title: 'Rusk', robots: { index: false } };

export default function Page() {
  return <App />;
}
