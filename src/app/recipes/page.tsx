import type { Metadata } from 'next';
import Link from 'next/link';
import { recipes } from '@/server/book';
import { Site } from '@/site/shell';

export const metadata: Metadata = { title: 'Recipes', description: `${recipes.length} public domain recipes, from weeknight dinners to bread.`, alternates: { canonical: '/recipes' } };

const groups = [['dinner', 'Dinners'], ['soup', 'Soups'], ['light', 'Light meals'], ['breakfast', 'Breakfast'], ['side', 'Sides'], ['sweet', 'Sweet things']] as const;

export default function Page() {
  return <Site><div className="page">
    <h1 className="page-title">{recipes.length} recipes</h1>
    <p className="lead">Written by home cooks and given to the public domain. Copy them, print them, change them.</p>
    <div className="chips wrap" style={{ marginTop: 22 }}>{groups.map(([id, name]) => <a className="chip" key={id} href={`#${id}`} style={{ textDecoration: 'none' }}>{name}</a>)}</div>
    {groups.map(([id, name]) => {
      const all = recipes.filter(recipe => recipe.course === id);
      const pictured = all.filter(recipe => recipe.photo);
      const rest = all.filter(recipe => !recipe.photo);
      return <section key={id} id={id} className="section"><h2 style={{ fontSize: 28 }}>{name}</h2>
        {pictured.length > 0 && <ul className="cards">{pictured.map(recipe => <li key={recipe.id}><Link className="card" href={`/recipes/${recipe.id}`} prefetch={false} style={{ display: 'block' }}>
          <img src={`/photos/${recipe.id}.webp`} alt="" loading="lazy" width="460" height="345" /><h3>{recipe.title}</h3>{recipe.minutes && <p className="soft small">{recipe.minutes} min</p>}</Link></li>)}</ul>}
        {rest.length > 0 && <ul style={{ columns: '230px', columnGap: 20, marginTop: 24 }}>{rest.map(recipe => <li key={recipe.id} style={{ breakInside: 'avoid', padding: '6px 0' }}><Link href={`/recipes/${recipe.id}`} prefetch={false}>{recipe.title}</Link></li>)}</ul>}
      </section>;
    })}
  </div></Site>;
}
