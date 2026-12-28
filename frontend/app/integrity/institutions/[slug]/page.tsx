import type { Metadata } from 'next';
import { IntegrityEntityDetail } from '../../../components/IntegrityEntityPages';
import { entityBySlug } from '../../../lib/integrity';

export const dynamic = 'force-dynamic';

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const entity = await entityBySlug('institutions', slug);
  if (!entity) return { title: 'Not found' };
  return {
    title: entity.name,
    description: `${entity.count.toLocaleString()} integrity records linked to ${entity.name}.`,
    alternates: { canonical: `/integrity/institutions/${entity.slug}/` },
  };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  return <IntegrityEntityDetail kind="institutions" slug={slug} />;
}
