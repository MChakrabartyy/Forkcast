import Link from 'next/link';
import { Site } from '@/site/shell';

export default function NotFound() {
  return <Site><div className="page"><h1 className="page-title">Nothing on this shelf.</h1><p className="lead">The page moved or never existed.</p><Link className="button" style={{ marginTop: 24 }} href="/recipes">Browse the recipes</Link></div></Site>;
}
