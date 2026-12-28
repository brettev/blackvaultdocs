import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IntegrityEntityDetail } from '../../../../../components/IntegrityEntityPages';
import { collectionLabel, entityBySlug } from '../../../../../lib/integrity';

export const dynamic = 'force-dynamic';

type Params = { slug: string; page: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug, page } = await params;
  const entity = await entityBySlug('collections', slug);
  if (!entity) return { title: 'Not found' };
  const name = collectionLabel(entity.slug, entity.name);
  return {
    title: `${name}, page ${page}`,
    alternates: { canonical: `/integrity/collections/${entity.slug}/page/${page}/` },
    robots: { index: false, follow: true },
  };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { slug, page: raw } = await params;
  const page = Number(raw);
  if (!Number.isInteger(page) || page < 2) notFound();
  return <IntegrityEntityDetail kind="collections" slug={slug} page={page} />;
}
