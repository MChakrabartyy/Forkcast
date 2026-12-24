import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Site } from '@/site/shell';
import { TryIt } from '@/site/try';

export const metadata: Metadata = { title: { absolute: 'Rusk: cook what’s about to go' }, alternates: { canonical: '/' } };

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function Home() {
  return <Site>
    <section className="hero">
      <div>
        <h1>Cook what’s about to go.</h1>
        <p className="lead">Rusk keeps track of how long your food has left and picks a dinner that uses it in time. It plans the week and writes the shopping list too.</p>
        <div className="row" style={{ marginTop: 28, flexWrap: 'wrap' }}><a className="button" href="/app">Set up your kitchen</a><Link className="button plain" href="/install">Put it on your phone</Link></div>
        <p className="soft small" style={{ marginTop: 14 }}>Free. No account, no email, no app store.</p>
      </div>
      <div className="shot"><Image src="/screens/tonight.webp" width={780} height={1688} alt="Rusk suggesting tonight’s dinner, with the food it uses up marked by day" priority sizes="330px" /></div>
    </section>
    <section className="band">
      <h2>One color for each day.</h2>
      <p className="lead">Restaurant kitchens put a colored dot on everything they store, so anyone can see what to use first. Rusk does the same for your fridge.</p>
      <ul className="week-key">{days.map((name, day) => <li key={name}><span className={`dot day-${day}`} aria-hidden="true">{name.slice(0, 2)}</span><span>{name.slice(0, 3)}<span className="unseen">{name.slice(3)}</span></span></li>)}</ul>
    </section>
    <section className="band split">
      <div><h2>Try it with your fridge.</h2><p className="lead">Type a few things that won’t last, with commas between them.</p></div>
      <TryIt />
    </section>
    <section className="band split">
      <div className="shot"><Image src="/screens/week.webp" width={780} height={1688} alt="A week of dinners in Rusk, one for each day" sizes="330px" /></div>
      <div><h2>The week, in the order food goes off.</h2><p className="lead">Fish on the night you buy it, potatoes on Thursday. Rusk fills the days you leave open and adds only what’s missing to your list, sorted by aisle.</p><p className="lead">Share the kitchen with whoever you live with and you both see the same list.</p></div>
    </section>
    <section className="band split">
      <div><h2>A recipe you can read from across the counter.</h2><p className="lead">One step at a time in large type. The screen stays on, and every cooking time in the recipe is a timer you can tap.</p></div>
      <div className="shot"><Image src="/screens/cook.webp" width={780} height={1688} alt="Cook mode showing one step and a running timer" sizes="330px" /></div>
    </section>
    <section className="band"><h2>Works in the store with no signal.</h2><p className="lead">Your list and recipes stay on your phone. Tick things off offline and Rusk catches up later.</p><a className="button" style={{ marginTop: 24 }} href="/app">Set up your kitchen</a></section>
  </Site>;
}
