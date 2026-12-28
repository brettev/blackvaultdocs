import Link from 'next/link';
import type { Metadata } from 'next';
import { IntegrityBreadcrumb, IntegrityNotice, Pager } from '../../components/IntegrityBits';
import { loadIntegrity, paginate } from '../../lib/integrity';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Hijacked journals',
  description:
    'Hijacked journal titles from the Retraction Watch Hijacked Journal Checker. These clones impersonate legitimate journals.',
  alternates: { canonical: '/integrity/hijacked/' },
};

export default async function HijackedIndexPage() {
  const { hijacked } = await loadIntegrity();
  const listing = paginate(hijacked, 1);
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <IntegrityBreadcrumb
        items={[
          { href: '/integrity/', label: 'integrity' },
          { label: 'hijacked' },
        ]}
      />
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">Hijacked journals</h1>
      <p className="mt-3 text-gray-400">
        {listing.total.toLocaleString()} titles from the Retraction Watch Hijacked Journal Checker.
        A hijacked journal clones a legitimate title or ISSN.
      </p>
      <IntegrityNotice />
      <ul className="mt-8 divide-y divide-gray-800">
        {listing.rows.map((row) => (
          <li key={row.slug} className="py-3">
            <Link href={`/integrity/hijacked/${row.slug}/`} className="text-gray-100 hover:text-red-400">
              {row.title}
            </Link>
            {row.originalTitle ? (
              <p className="mt-1 text-sm text-gray-500">Original: {row.originalTitle}</p>
            ) : null}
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
