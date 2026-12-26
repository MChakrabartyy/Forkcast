import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { recipes, recipesById } from '@/server/book';
import { siteUrl } from '@/server/site';
import { Site } from '@/site/shell';

interface Props { params: Promise<{ id: string }> }
export const dynamicParams = false;
export const generateStaticParams = () => recipes.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const recipe = recipesById.get((await params).id);
  if (!recipe) return {};
  return { title: recipe.title, description: recipe.note, alternates: { canonical: `/recipes/${recipe.id}` }, ...(recipe.photo && { openGraph: { images: [`/photos/${recipe.id}.webp`] } }) };
}

export default async function Page({ params }: Props) {
  const recipe = recipesById.get((await params).id);
  if (!recipe) notFound();
  const data = {
    '@context': 'https://schema.org', '@type': 'Recipe', name: recipe.title, description: recipe.note,
    ...(recipe.author && { author: { '@type': 'Person', name: recipe.author } }), ...(recipe.photo && { image: `${siteUrl}/photos/${recipe.id}.webp` }),
    ...(recipe.minutes && { totalTime: `PT${recipe.minutes}M` }), ...(recipe.serves && { recipeYield: String(recipe.serves) }), ...(recipe.cuisine && { recipeCuisine: recipe.cuisine }),
    recipeIngredient: recipe.lines.map(line => line.raw), recipeInstructions: recipe.steps.map(text => ({ '@type': 'HowToStep', text })), license: 'https://unlicense.org',
  };
  return <Site><article className="page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
    <h1 className="page-title">{recipe.title}</h1>
    <p className="lead">{recipe.note}</p>
    <p className="facts" style={{ marginTop: 14 }}>{recipe.minutes && <span>{recipe.roughTime && 'About '}{recipe.minutes} min</span>}{recipe.serves && <span>Serves {recipe.serves}</span>}{recipe.cuisine && <span>{recipe.cuisine}</span>}{recipe.author && <span>By {recipe.author}</span>}</p>
    {recipe.photo && <img className="recipe-photo" src={`/photos/${recipe.id}.webp`} alt={recipe.title} />}
    <div className="recipe-page">
      <section><h2>What goes in</h2><ul className="list lines" style={{ marginTop: 12 }}>{recipe.lines.map((line, index) => <li key={index}>{line.raw}</li>)}</ul>
        <a className="button wide" style={{ marginTop: 14 }} href={`/app/recipes/${recipe.id}`}>Cook this in Rusk</a></section>
      <section><h2 style={{ marginBottom: 14 }}>How it’s made</h2><ol className="steps">{recipe.steps.map((step, index) => <li key={index}><p>{step}</p></li>)}</ol></section>
    </div>
  </article></Site>;
}
