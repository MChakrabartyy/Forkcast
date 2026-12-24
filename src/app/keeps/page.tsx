import type { Metadata } from 'next';
import { ingredients } from '@/domain/catalogue';
import { aisles } from '@/domain/groceries';
import { Site } from '@/site/shell';

export const metadata: Metadata = { title: 'How long food keeps', description: `How long ${ingredients.filter(item => item.source).length} foods keep in the fridge, freezer and cupboard, from USDA storage advice.`, alternates: { canonical: '/keeps' } };

function span(range: [number, number] | undefined): string {
  if (!range) return '';
  const [low, high] = range;
  const [size, unit] = high < 14 ? [1, 'day'] : high < 60 ? [7, 'week'] : [30, 'month'];
  const from = Math.max(1, Math.round(low / size));
  const to = Math.max(1, Math.round(high / size));
  return from === to ? `${to} ${unit}${to === 1 ? '' : 's'}` : `${from} to ${to} ${unit}s`;
}

export default function Page() {
  return <Site><div className="page">
    <h1 className="page-title">How long food keeps</h1>
    <p className="lead">Storage times from the USDA’s FoodKeeper data, counted from the day you bring the food home. They’re about quality as much as safety, so look and smell before you decide.</p>
    <p className="soft" style={{ marginTop: 10 }}>Foods marked with a star are our own estimate.</p>
    {aisles.map(aisle => {
      const items = ingredients.filter(item => item.aisle === aisle.id && item.source && Object.keys(item.keeps).length).sort((a, b) => a.name.localeCompare(b.name));
      return items.length > 0 && <section className="section" key={aisle.id}><h2>{aisle.name}</h2><div className="table-wrap" tabIndex={0} role="region" aria-label={`${aisle.name} storage times`}><table>
        <thead><tr><th>Food</th><th>Fridge</th><th>Freezer</th><th>Cupboard</th></tr></thead>
        <tbody>{items.map(item => <tr key={item.id}><td>{item.name}{item.source === 'Rusk' && ' *'}</td><td>{span(item.keeps.fridge)}</td><td>{span(item.keeps.freezer)}</td><td>{span(item.keeps.cupboard)}</td></tr>)}</tbody>
      </table></div></section>;
    })}
  </div></Site>;
}
