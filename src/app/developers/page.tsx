import type { Metadata } from 'next';
import { endpoints } from '@/server/reference';
import { siteUrl } from '@/server/site';
import { tools } from '@/server/tools';
import { Site } from '@/site/shell';

export const metadata: Metadata = { title: 'API and MCP', description: 'A free API and MCP server for dinner suggestions, recipes and food storage times.', alternates: { canonical: '/developers' } };

const table = (open: boolean) => <div className="table-wrap" tabIndex={0} role="region" aria-label={open ? 'Open endpoints' : 'Kitchen endpoints'}><table><tbody>{endpoints.filter(entry => Boolean(entry.open) === open).map(entry => <tr key={entry.method + entry.path}><td><code>{entry.method.toUpperCase()} {entry.path}</code></td><td>{entry.does}</td></tr>)}</tbody></table></div>;

export default function Page() {
  return <Site><div className="page">
    <h1 className="page-title">API</h1>
    <p className="lead">Everything the app does goes through these endpoints, and you can use them too. They start with <code>/api/v1</code> and speak JSON. <a href="/api/v1/openapi.json">OpenAPI file</a></p>
    <section className="section"><h2>Without a key</h2><p>Send some foods, get dinners back.</p>
      <pre tabIndex={0}><code>{`curl ${siteUrl}/api/v1/suggestions \\
  -H 'Content-Type: application/json' \\
  -d '{"foods": [{"name": "spinach"}, {"name": "eggs"}], "limit": 3}'`}</code></pre>{table(true)}</section>
    <section className="section"><h2>With a key</h2><p>Make an API key in the app, under Settings. It opens one kitchen, so treat it like a password. Send it as a bearer token.</p>
      <pre tabIndex={0}><code>{`curl ${siteUrl}/api/v1/kitchen \\
  -H "Authorization: Bearer $RUSK_KEY"`}</code></pre>{table(false)}</section>
    <section className="section" id="mcp"><h2>For AI assistants</h2><p>Rusk is also an MCP server, so an assistant can look things up or help run your kitchen. Put your own time zone in the address. Without one, Rusk uses UTC and can be a day ahead at dinnertime.</p>
      <pre tabIndex={0}><code>{`claude mcp add --transport http rusk \\
  "${siteUrl}/mcp?tz=America/New_York" \\
  --header "Authorization: Bearer $RUSK_KEY"`}</code></pre>
      <p style={{ marginTop: 14 }}>Any assistant can use the lookup tools without the header. The kitchen tools need an API key, so they only work in assistants that let you set one.</p>
      {[false, true].map(kitchen => <div className="table-wrap" key={String(kitchen)} tabIndex={0} role="region" aria-label={kitchen ? 'Kitchen tools' : 'Lookup tools'}><table><tbody>{tools.filter(tool => tool.kitchen === kitchen).map(tool => <tr key={tool.name}><td style={{ whiteSpace: 'normal' }}><code>{tool.name}</code><br />{tool.description}</td></tr>)}</tbody></table></div>)}</section>
    <section className="section prose"><h2>Good to know</h2><ul>
      <li>Changes answer with the whole kitchen as it is afterwards.</li>
      <li>Send <code>x-rusk-day: YYYY-MM-DD</code> with the cook’s local date. Without it, Rusk uses today in UTC.</li>
      <li>You choose the <code>id</code> of anything you add, as a UUID. Sending the same request twice adds it once.</li>
      <li>Errors look like <code>{'{"error": {"code", "message"}}'}</code>. A 429 means slow down.</li>
      <li>Each address gets 120 requests a minute, and each kitchen 600 every 15 minutes. A kitchen holds up to 500 foods, 300 things to buy and 10 API keys.</li>
    </ul></section>
  </div></Site>;
}
