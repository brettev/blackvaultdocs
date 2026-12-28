import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IntegrityEntityIndex } from '../../../../components/IntegrityEntityPages';

export const dynamic = 'force-dynamic';

type Params = { page: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { page } = await params;
  return {
    title: 'Integrity institutions, page ' + page,
    alternates: { canonical: `/integrity/institutions/page/${page}/` },
    robots: { index: false, follow: true },
  };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { page: raw } = await params;
  const page = Number(raw);
  if (!Number.isInteger(page) || page < 2) notFound();
  return <IntegrityEntityIndex kind="institutions" page={page} />;
}
