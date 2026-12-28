import Link from 'next/link';
import type { ReactNode } from 'react';
import { Mark } from '@/client/mark';

/** Every page of the website. The home page is `wide`: its sections run edge to edge and its top wears today's color. */
export function Site({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <div className={wide ? 'web home' : 'web'}>
    <header className="site-top wrap">
      <Link href="/" className="logo-link" aria-label="Rusk home"><Mark /></Link>
      <nav aria-label="Main"><Link href="/how">How it works</Link><Link href="/recipes">Recipes</Link><Link href="/keeps">How long food keeps</Link><Link href="/developers">Developers</Link><a className="button slim" href="/app">Open Rusk</a></nav>
    </header>
    <main className={wide ? undefined : 'wrap'}>{children}</main>
    <footer className="site-foot wrap">
      <Mark />
      <nav aria-label="Everything on this site">
        <a href="/app">Open the app</a><Link href="/install">Put it on your phone</Link><Link href="/how">How it works</Link><Link href="/recipes">Recipes</Link><Link href="/keeps">How long food keeps</Link><Link href="/developers">API and MCP</Link><Link href="/about">Sources and privacy</Link><a href="https://github.com/MChakrabartyy/rusk">Code on GitHub</a>
      </nav>
    </footer>
  </div>;
}

/** Bars are ink, because a color in Rusk always means a weekday. */
export function Bars({ rows }: { rows: [label: string, percent: number][] }) {
  return <dl className="bars">{rows.map(([label, percent], index) => <div key={label} className={index ? undefined : 'ours'}>
    <dt>{label}</dt><dd><span className="bar" style={{ width: `${percent}%` }} /><b>{Math.round(percent)}%</b></dd>
  </div>)}</dl>;
}
