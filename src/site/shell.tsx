import Link from 'next/link';
import type { ReactNode } from 'react';
import { Mark } from '@/client/mark';

export function Site({ children }: { children: ReactNode }) {
  return <div className="site">
    <header className="site-top">
      <Link href="/" className="logo" aria-label="Rusk home"><Mark /></Link>
      <nav aria-label="Main"><Link href="/recipes">Recipes</Link><Link href="/keeps">How long food keeps</Link><Link href="/developers">API</Link><a className="button slim" href="/app">Open Rusk</a></nav>
    </header>
    <main>{children}</main>
    <footer className="site-foot">
      <Link href="/recipes">Recipes</Link><Link href="/keeps">How long food keeps</Link><Link href="/install">Put it on your phone</Link><Link href="/developers">API</Link><Link href="/about">Sources and privacy</Link>
      <a href="https://github.com/MChakrabartyy/rusk">Code on GitHub</a>
    </footer>
  </div>;
}
