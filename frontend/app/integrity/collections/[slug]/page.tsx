import type { Metadata } from 'next';
import { IntegrityEntityDetail } from '../../../components/IntegrityEntityPages';
import { collectionLabel, entityBySlug } from '../../../lib/integrity';

export const dynamic = 'force-dynamic';

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const entity = await entityBySlug('collections', slug);
  if (!entity) return { title: 'Not found' };
  const name = collectionLabel(entity.slug, entity.name);
  return {
    title: name,
    description: `${entity.count.toLocaleString()} integrity records linked to ${name}.`,
    alternates: { canonical: `/integrity/collections/${entity.slug}/` },
  };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  return <IntegrityEntityDetail kind="collections" slug={slug} />;
}
