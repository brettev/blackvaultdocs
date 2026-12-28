import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IntegrityBreadcrumb, IntegrityNotice, Pager } from '../../../../components/IntegrityBits';
import { loadIntegrity, paginate } from '../../../../lib/integrity';

export const dynamic = 'force-dynamic';

type Params = { page: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { page } = await params;
  return {
    title: `Hijacked journals, page ${page}`,
    alternates: { canonical: `/integrity/hijacked/page/${page}/` },
    robots: { index: false, follow: true },
  };
}

export default async function HijackedPagedPage({ params }: { params: Promise<Params> }) {
  const { page: raw } = await params;
  const page = Number(raw);
  if (!Number.isInteger(page) || page < 2) notFound();
  const { hijacked } = await loadIntegrity();
  const listing = paginate(hijacked, page);
  if (page > listing.pages) notFound();
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <IntegrityBreadcrumb
        items={[
          { href: '/integrity/', label: 'integrity' },
          { href: '/integrity/hijacked/', label: 'hijacked' },
          { label: `page ${page}` },
        ]}
      />
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">Hijacked journals</h1>
      <IntegrityNotice />
      <ul className="mt-8 divide-y divide-gray-800">
        {listing.rows.map((row) => (
          <li key={row.slug} className="py-3">
            <Link href={`/integrity/hijacked/${row.slug}/`} className="text-gray-100 hover:text-red-400">
              {row.title}
            </Link>
          </li>
        ))}
      </ul>
      <Pager
        page={listing.page}
        pages={listing.pages}
        hrefFor={(n) => (n <= 1 ? '/integrity/hijacked/' : `/integrity/hijacked/page/${n}/`)}
      />
    </div>
  );
}
