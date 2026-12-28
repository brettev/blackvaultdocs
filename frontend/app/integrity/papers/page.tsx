import type { Metadata } from 'next';
import { IntegrityBreadcrumb, IntegrityNotice, Pager, PaperList } from '../../components/IntegrityBits';
import { loadIntegrity, paginate } from '../../lib/integrity';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Integrity papers',
  description: 'Index of retracted papers, expressions of concern, and labeled integrity flags.',
  alternates: { canonical: '/integrity/papers/' },
};

export default async function IntegrityPapersIndexPage() {
  const { papers } = await loadIntegrity();
  const listing = paginate(papers, 1);
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <IntegrityBreadcrumb
        items={[
          { href: '/integrity/', label: 'integrity' },
          { label: 'papers' },
        ]}
      />
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">Papers</h1>
      <p className="mt-3 text-gray-400">{listing.total.toLocaleString()} records.</p>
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
