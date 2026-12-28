import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IntegrityBreadcrumb, IntegrityNotice, StatusBadge } from '../../../components/IntegrityBits';
import { collectionLabel, doiUrl, integritySlugify, loadIntegrity } from '../../../lib/integrity';
import { breadcrumbJsonLd, jsonLdString } from '../../../lib/jsonLd';

export const dynamic = 'force-dynamic';

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const { papersBySlug } = await loadIntegrity();
  const paper = papersBySlug.get(slug);
  if (!paper) return { title: 'Paper not found' };
  const title = paper.title;
  const description = `${paper.status === 'flagged' ? 'Flagged' : 'Integrity record'} for ${paper.title}. ${paper.journal}. ${paper.publisher}.`;
  return {
    title,
    description,
    alternates: { canonical: `/integrity/papers/${paper.slug}/` },
    openGraph: { title, description, type: 'article' },
  };
}

export default async function IntegrityPaperPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const corpus = await loadIntegrity();
  const paper = corpus.papersBySlug.get(slug);
  if (!paper) notFound();

  const breadcrumb = breadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Integrity', path: '/integrity/' },
    { name: 'Papers', path: '/integrity/papers/' },
    { name: paper.title, path: `/integrity/papers/${paper.slug}/` },
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ScholarlyArticle',
    headline: paper.title,
    url: `https://blackvaultdocs.com/integrity/papers/${paper.slug}/`,
    isPartOf: paper.journal,
    publisher: paper.publisher,
    datePublished: paper.year ? String(paper.year) : undefined,
    identifier: paper.doi || undefined,
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumb) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }}
      />
      <IntegrityBreadcrumb
        items={[
          { href: '/integrity/', label: 'integrity' },
          { href: '/integrity/papers/', label: 'papers' },
          { label: paper.slug },
        ]}
      />
      <div className="mt-4">
        <StatusBadge status={paper.status} />
      </div>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">{paper.title}</h1>
      <IntegrityNotice />

      <dl className="mt-8 grid gap-4 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-widest text-gray-500">Journal / venue</dt>
          <dd className="mt-1">
            <Link href={`/integrity/journals/${paper.journalSlug}/`} className="text-red-400 hover:text-red-300">
              {paper.journal}
            </Link>
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-widest text-gray-500">Publisher</dt>
          <dd className="mt-1">
            <Link href={`/integrity/publishers/${paper.publisherSlug}/`} className="text-red-400 hover:text-red-300">
              {paper.publisher}
            </Link>
          </dd>
        </div>
        {paper.doi ? (
          <div>
            <dt className="text-xs uppercase tracking-widest text-gray-500">DOI</dt>
            <dd className="mt-1">
              <a href={doiUrl(paper.doi)} className="text-red-400 hover:text-red-300" target="_blank" rel="noopener noreferrer">
                {paper.doi}
              </a>
            </dd>
          </div>
        ) : null}
        {paper.noticeDoi ? (
          <div>
            <dt className="text-xs uppercase tracking-widest text-gray-500">Notice DOI</dt>
            <dd className="mt-1">
              <a href={doiUrl(paper.noticeDoi)} className="text-red-400 hover:text-red-300" target="_blank" rel="noopener noreferrer">
                {paper.noticeDoi}
              </a>
            </dd>
          </div>
        ) : null}
        {paper.year ? (
          <div>
            <dt className="text-xs uppercase tracking-widest text-gray-500">Publication year</dt>
            <dd className="mt-1 text-gray-200">{paper.year}</dd>
          </div>
        ) : null}
        {paper.retractionDate ? (
          <div>
            <dt className="text-xs uppercase tracking-widest text-gray-500">Notice date</dt>
            <dd className="mt-1 text-gray-200">{paper.retractionDate}</dd>
          </div>
        ) : null}
      </dl>

      {paper.authors.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-400">Authors</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {paper.authors.map((name, i) => {
              const slug = integritySlugify(name);
              const linked = paper.authorSlugs.includes(slug);
              return (
                <li key={`${name}-${i}`}>
                  {linked ? (
                    <Link href={`/integrity/authors/${slug}/`} className="rounded border border-gray-800 px-2 py-1 text-sm text-gray-200 hover:border-gray-600">
                      {name}
                    </Link>
                  ) : (
                    <span className="rounded border border-gray-800 px-2 py-1 text-sm text-gray-400">{name}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {paper.institutions.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-400">Institutions</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {paper.institutions.map((name) => {
              const slug = integritySlugify(name);
              const linked = paper.institutionSlugs.includes(slug);
              return (
                <li key={name}>
                  {linked ? (
                    <Link href={`/integrity/institutions/${slug}/`} className="rounded border border-gray-800 px-2 py-1 text-sm text-gray-200 hover:border-gray-600">
                      {name}
                    </Link>
                  ) : (
                    <span className="rounded border border-gray-800 px-2 py-1 text-sm text-gray-400">{name}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {paper.countries.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-400">Countries</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {paper.countrySlugs.map((slug, i) => (
              <li key={slug}>
                <Link href={`/integrity/countries/${slug}/`} className="rounded border border-gray-800 px-2 py-1 text-sm text-gray-200 hover:border-gray-600">
                  {paper.countries[i] ?? slug}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {paper.reasons.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-400">Recorded reasons</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {paper.reasonSlugs.map((slug, i) => (
              <li key={slug}>
                <Link href={`/integrity/reasons/${slug}/`} className="rounded border border-gray-800 px-2 py-1 text-sm text-gray-200 hover:border-gray-600">
                  {paper.reasons[i] ?? slug}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {paper.collections.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-400">Collections</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {paper.collections.map((slug) => (
              <li key={slug}>
                <Link href={`/integrity/collections/${slug}/`} className="rounded border border-gray-800 px-2 py-1 text-sm text-gray-200 hover:border-gray-600">
                  {collectionLabel(slug)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {paper.rngFinding ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-400">Flag note</h2>
          <p className="mt-3 whitespace-pre-wrap text-sm text-gray-300">{paper.rngFinding}</p>
        </section>
      ) : null}

      <p className="mt-10 text-xs text-gray-500">Sources: {paper.sources.join(', ')}</p>
    </div>
  );
}
