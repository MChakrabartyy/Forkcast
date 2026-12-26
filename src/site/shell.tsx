import Link from 'next/link';
import type { ReactNode } from 'react';
import { Mark } from '@/client/mark';

export function Site({ children }: { children: ReactNode }) {
  return <div className="site">
    <header className="site-top">
      <Link href="/" className="logo" aria-label="Rusk home"><Mark /></Link>
      <nav aria-label="Main"><Link href="/how">How it works</Link><Link href="/recipes">Recipes</Link><Link href="/keeps">How long food keeps</Link><Link href="/developers">Developers</Link><a className="button slim" href="/app">Open Rusk</a></nav>
    </header>
    <main>{children}</main>
    <footer className="site-foot">
      <div><Mark /><p className="soft small">Cook what’s about to go.</p></div>
      <nav aria-label="Rusk"><h2>Rusk</h2><a href="/app">Open the app</a><Link href="/install">Put it on your phone</Link><Link href="/how">How it works</Link></nav>
      <nav aria-label="Reference"><h2>Look things up</h2><Link href="/recipes">Recipes</Link><Link href="/keeps">How long food keeps</Link></nav>
      <nav aria-label="Behind it"><h2>Behind it</h2><Link href="/developers">Developers</Link><Link href="/about">Sources and privacy</Link><a href="https://github.com/MChakrabartyy/rusk">Code on GitHub</a></nav>
    </footer>
  </div>;
}

/** Bars are ink, because a color in Rusk always means a weekday. */
export function Bars({ rows }: { rows: [label: string, percent: number][] }) {
  return <dl className="bars">{rows.map(([label, percent], index) => <div key={label} className={index ? undefined : 'ours'}>
    <dt>{label}</dt><dd><span className="bar" style={{ width: `${percent}%` }} /><b>{Math.round(percent)}%</b></dd>
  </div>)}</dl>;
}
