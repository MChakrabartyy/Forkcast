import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import measured from '../../data/measured.json';
import { UseByDot } from '@/client/parts';
import { toDay, weekdayNames } from '@/domain/dates';
import { suggest } from '@/server/schemas';
import { suggestDinners } from '@/server/suggest';
import { exampleWeek } from '@/site/example';
import { Bars, Site } from '@/site/shell';
import { TodayNote, TryIt } from '@/site/try';

export const metadata: Metadata = { title: { absolute: 'Rusk: cook what’s about to go' }, alternates: { canonical: '/' } };

const start = 'eggs, spinach';

const list = new Intl.ListFormat('en-US');

const phones = [
  ['week', 'Seven nights, in the order your food goes off.'],
  ['tonight', 'One dinner for tonight. Skip it and you get the next best.'],
  ['cook', 'One step at a time, with a timer for every cooking time.'],
] as const;

export default function Home() {
  const { fridge, monday, week } = exampleWeek();
  const built = toDay(new Date());
  const first = suggestDinners(suggest.parse({ foods: start.split(',').map(name => ({ name })), limit: 3 }), built);
  return <Site wide>
    <section className="hero wrap">
      <div className="opening">
        <h1>Cook what’s about to go.</h1>
        <div><p>Rusk knows how long food keeps and picks a dinner that uses it in time.</p>
          <a className="button" href="/app">Set up your kitchen</a></div>
      </div>
      <TryIt start={start} first={first} built={built} />
      <div className="day-key"><ul aria-hidden="true">{weekdayNames.map((name, day) => <li key={name} className={`dot day-${day}`}>{name.slice(0, 2)}</li>)}</ul><TodayNote /></div>
    </section>

    <section className="wrap plan" aria-labelledby="week-title">
      <h2 id="week-title">One fridge, seven dinners.</h2>
      <ul className="labels">{fridge.map(food => <li key={food.id}><UseByDot useBy={food.useBy} today={monday} />{food.name}</li>)}</ul>
      <ol className="shelf">{week.map(({ day, recipe, uses }) => <li key={day}><Link href={`/recipes/${recipe.id}`} prefetch={false}>
        <img src={`/photos/${recipe.id}.webp`} alt="" width="320" height="400" loading="lazy" />
        <span className={`dot day-${day}`} aria-hidden="true">{weekdayNames[day]!.slice(0, 2)}</span>
        <span className="unseen">{weekdayNames[day]}: </span><strong>{recipe.title}</strong>
        <span className="soft small">{uses.length ? `Uses the ${list.format(uses)}` : 'Nothing left to rescue'}</span>
      </Link></li>)}</ol>
    </section>

    <section className="counter wrap">
      <div className="opening"><h2>It’s an app, without the app store.</h2>
        <div><p>Add it from your browser. It opens full screen and works in the store with no signal.</p><Link className="button" href="/install">Put it on your phone</Link></div></div>
      <ul className="phones">{phones.map(([file, text]) => <li key={file}><p>{text}</p>
        <div className="shot"><Image src={`/phone/${file}.webp`} width={780} height={1688} alt="" sizes="(max-width: 760px) 74vw, 340px" /></div></li>)}</ul>
    </section>

    <section className="wrap proof">
      <h2>In {measured.kitchens.toLocaleString('en-US')} simulated kitchens, Rusk used {Math.round(measured.rusk)}% of the food in time.</h2>
      <Bars rows={[['Rusk', measured.rusk], ['Cooking whatever uses the most food, ignoring dates', measured.most], ['Any dinner that uses something at home', measured.any]]} />
      <p className="soft">Of the food due within the week, how much was cooked by its day. <Link href="/how#measured">How we measured it</Link></p>
    </section>

    <section className="wrap close">
      <h2>What’s in your fridge?</h2>
      <a className="button" href="/app">Set up your kitchen</a>
      <p className="soft">Free, with no account and no email. Dates are estimates, so look and smell too. <Link href="/how#limits">What Rusk can and can’t do</Link></p>
    </section>
  </Site>;
}
