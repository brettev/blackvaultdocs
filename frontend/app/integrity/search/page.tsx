import type { Metadata } from 'next';
import { IntegrityBreadcrumb, IntegrityNotice, PaperList } from '../../components/IntegrityBits';
import { loadIntegrity, searchIntegrity } from '../../lib/integrity';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Search the integrity wiki',
  description: 'Search retracted papers, flags, journals, publishers, and authors in the BlackVaultDocs integrity wiki.',
  alternates: { canonical: '/integrity/search/' },
  robots: { index: true, follow: true },
};

export default async function IntegritySearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = '' } = await searchParams;
  const query = q.trim();
  const { meta } = await loadIntegrity();
  const results = query ? await searchIntegrity(query) : [];

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <IntegrityBreadcrumb
        items={[
          { href: '/integrity/', label: 'integrity' },
          { label: 'search' },
        ]}
      />
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">Search the integrity wiki</h1>
      <p className="mt-3 text-gray-400">
        Search {meta.paperCount.toLocaleString()} papers by title, DOI, journal, publisher, or author.
      </p>
      <IntegrityNotice />
      <form action="/integrity/search/" method="get" className="mt-8">
        <label htmlFor="integrity-q" className="sr-only">
          Search integrity records
        </label>
        <input
          id="integrity-q"
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Title, DOI, journal, author…"
          className="w-full rounded-md border border-gray-800 bg-gray-950 px-4 py-3 font-mono text-sm text-gray-100 placeholder:text-gray-600 focus:border-red-800 focus:outline-none"
        />
      </form>
      {query ? (
        <div className="mt-8">
          <p className="text-sm text-gray-500">
            {results.length.toLocaleString()} match{results.length === 1 ? '' : 'es'}
            {results.length === 100 ? ' (first 100)' : ''} for “{query}”
          </p>
          <div className="mt-4">
            <PaperList papers={results} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
