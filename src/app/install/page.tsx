import type { Metadata } from 'next';
import { Site } from '@/site/shell';

export const metadata: Metadata = { title: 'Put Rusk on your phone', description: 'Add Rusk to your home screen in three taps. No app store.', alternates: { canonical: '/install' } };

export default function Page() {
  return <Site><div className="page prose explain"><section className="top-align"><div>
    <h1 className="page-title">Put Rusk on your phone</h1>
    <p className="lead">Rusk installs from the browser. It gets its own icon, opens full screen and works without signal.</p>
    <h2>iPhone and iPad</h2><ol><li>Open <a href="/app">Rusk</a> in Safari.</li><li>Tap the Share button.</li><li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li></ol>
    <h2>Android</h2><ol><li>Open <a href="/app">Rusk</a> in Chrome.</li><li>Open the menu with three dots.</li><li>Choose <strong>Add to Home screen</strong>, then <strong>Install</strong>.</li></ol>
    <h2>If your kitchen looks empty afterwards</h2><p>An installed app can start with a clean slate. In the browser, open Settings and choose <strong>Invite someone</strong>. Then open the installed app, choose <strong>Join a kitchen</strong> and type the code. Doing it before you add much food saves you the trouble.</p>
  </div><div className="shot"><img src="/phone/tonight.webp" alt="Rusk on a phone, showing tonight’s dinner" width="780" height="1688" /></div></section></div></Site>;
}
