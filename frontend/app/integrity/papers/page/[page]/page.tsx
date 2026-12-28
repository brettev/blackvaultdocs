import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IntegrityBreadcrumb, IntegrityNotice, Pager, PaperList } from '../../../../components/IntegrityBits';
import { loadIntegrity, paginate } from '../../../../lib/integrity';

export const dynamic = 'force-dynamic';

type Params = { page: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { page } = await params;
  return {
    title: `Integrity papers, page ${page}`,
    alternates: { canonical: `/integrity/papers/page/${page}/` },
    robots: { index: false, follow: true },
  };
}

export default async function IntegrityPapersPagedPage({ params }: { params: Promise<Params> }) {
  const { page: raw } = await params;
  const page = Number(raw);
  if (!Number.isInteger(page) || page < 2) notFound();
  const { papers } = await loadIntegrity();
  const listing = paginate(papers, page);
  if (page > listing.pages) notFound();
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <IntegrityBreadcrumb
        items={[
          { href: '/integrity/', label: 'integrity' },
          { href: '/integrity/papers/', label: 'papers' },
          { label: `page ${page}` },
        ]}
      />
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">Papers</h1>
      <IntegrityNotice />
      <div className="mt-8">
        <PaperList papers={listing.rows} />
      </div>
      <Pager
        page={listing.page}
        pages={listing.pages}
        hrefFor={(n) => (n <= 1 ? '/integrity/papers/' : `/integrity/papers/page/${n}/`)}
      />
    </div>
  );
}
