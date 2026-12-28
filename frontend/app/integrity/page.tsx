import Link from 'next/link';
import type { Metadata } from 'next';
import { IntegrityBreadcrumb, IntegrityNotice, PaperList } from '../components/IntegrityBits';
import { collectionLabel, loadIntegrity } from '../lib/integrity';
import { breadcrumbJsonLd, jsonLdString } from '../lib/jsonLd';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Paper integrity wiki',
  description:
    'Browse retracted papers, publishers, institutions, journals, and 2026 integrity collections. Status labels distinguish retractions from flags.',
  alternates: { canonical: '/integrity/' },
};

export default async function IntegrityHubPage() {
  const corpus = await loadIntegrity();
  const { meta } = corpus;
  const featured = [
    'ieee-october-2026',
    'rng-flags-2026',
    'paper-mill',
    'image-sharing',
    'peer-review',
    'tortured-phrases',
  ]
    .map((slug) => corpus.collectionsBySlug.get(slug))
    .filter(Boolean);
  const recent = corpus.papers
    .filter((p) => p.retractionYear === 2026 || p.collections.includes('rng-flags-2026'))
    .slice(0, 12);
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Integrity', path: '/integrity/' },
  ]);

  const tiles = [
    { href: '/integrity/papers/', label: 'Papers', value: meta.paperCount },
    { href: '/integrity/journals/', label: 'Journals', value: meta.journalCount },
    { href: '/integrity/publishers/', label: 'Publishers', value: meta.publisherCount },
    { href: '/integrity/institutions/', label: 'Institutions', value: meta.institutionCount },
    { href: '/integrity/countries/', label: 'Countries', value: meta.countryCount },
    { href: '/integrity/reasons/', label: 'Reasons', value: meta.reasonCount },
    { href: '/integrity/authors/', label: 'Authors', value: meta.authorCount },
    { href: '/integrity/hijacked/', label: 'Hijacked journals', value: meta.hijackedCount },
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumb) }}
      />
      <IntegrityBreadcrumb items={[{ label: 'integrity' }]} />
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">
        Paper integrity wiki
      </h1>
      <p className="mt-4 max-w-3xl text-gray-300">
        A linked index of retracted papers, expressions of concern, and clearly
        labeled 2026 flags. Each paper points at its journal, publisher,
        institutions, country, and recorded reasons. This collection sits beside
        the declassified documents archive and uses public bibliographic sources.
      </p>
      <IntegrityNotice />

      <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {tiles.map((tile) => (
          <Link
            key={tile.href}
            href={tile.href}
            className="rounded-md border border-gray-800 bg-gray-900/40 p-4 hover:border-gray-600"
          >
            <div className="text-2xl font-bold text-white tabular-nums">
              {tile.value.toLocaleString()}
            </div>
            <div className="mt-1 text-sm text-gray-400">{tile.label}</div>
          </Link>
        ))}
      </div>

      <section className="mt-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold text-white">2026 collections</h2>
          <Link href="/integrity/collections/" className="text-sm text-red-400 hover:text-red-300">
            All collections
          </Link>
        </div>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {featured.map((col) =>
            col ? (
              <li key={col.slug}>
                <Link
                  href={`/integrity/collections/${col.slug}/`}
                  className="block rounded-md border border-gray-800 p-4 hover:border-gray-600"
                >
                  <div className="font-semibold text-gray-100">{collectionLabel(col.slug, col.name)}</div>
                  <p className="mt-1 text-sm text-gray-500">{col.description}</p>
                  <p className="mt-2 text-xs text-gray-500">{col.count.toLocaleString()} papers</p>
                </Link>
              </li>
            ) : null,
          )}
        </ul>
      </section>

      <section className="mt-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold text-white">Recent 2026 records</h2>
          <Link href="/integrity/search/" className="text-sm text-red-400 hover:text-red-300">
            Search the wiki
          </Link>
        </div>
        <div className="mt-4">
          <PaperList papers={recent} />
        </div>
      </section>

      <section className="mt-12 text-sm text-gray-500">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-400">Sources</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          {meta.sources.map((src) => (
            <li key={src}>{src}</li>
          ))}
        </ul>
        <p className="mt-3">Corpus generated {meta.generatedAt}.</p>
      </section>
    </div>
  );
}
