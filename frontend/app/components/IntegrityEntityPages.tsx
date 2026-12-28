import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  IntegrityBreadcrumb,
  IntegrityNotice,
  Pager,
  PaperList,
} from './IntegrityBits';
import {
  collectionLabel,
  entitiesFor,
  entityBySlug,
  paginate,
  papersForEntity,
  type IntegrityKind,
} from '../lib/integrity';
import { breadcrumbJsonLd, jsonLdString } from '../lib/jsonLd';

const KIND_LABEL: Record<IntegrityKind, string> = {
  journals: 'Journals and conferences',
  publishers: 'Publishers',
  institutions: 'Institutions',
  countries: 'Countries',
  reasons: 'Retraction reasons',
  authors: 'Authors',
  collections: 'Collections',
};

function displayName(kind: IntegrityKind, slug: string, name: string): string {
  return kind === 'collections' ? collectionLabel(slug, name) : name;
}

export async function IntegrityEntityIndex({
  kind,
  page = 1,
}: {
  kind: IntegrityKind;
  page?: number;
}) {
  const rows = await entitiesFor(kind);
  const listing = paginate(rows, page);
  if (page > 1 && (page !== listing.page || page > listing.pages)) notFound();
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Integrity', path: '/integrity/' },
    { name: KIND_LABEL[kind], path: `/integrity/${kind}/` },
  ]);
  const hrefFor = (n: number) =>
    n <= 1 ? `/integrity/${kind}/` : `/integrity/${kind}/page/${n}/`;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumb) }}
      />
      <IntegrityBreadcrumb
        items={[
          { href: '/integrity/', label: 'integrity' },
          { label: kind },
        ]}
      />
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">
        {KIND_LABEL[kind]}
      </h1>
      <p className="mt-3 max-w-2xl text-gray-400">
        {listing.total.toLocaleString()} {kind} linked from the integrity corpus.
      </p>
      <IntegrityNotice />
      <ul className="mt-8 divide-y divide-gray-800">
        {listing.rows.map((row) => (
          <li key={row.slug} className="py-3 flex items-baseline justify-between gap-4">
            <Link
              href={`/integrity/${kind}/${row.slug}/`}
              className="text-gray-100 hover:text-red-400"
            >
              {displayName(kind, row.slug, row.name)}
            </Link>
            <span className="text-sm text-gray-500 tabular-nums">
              {row.count.toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
      <Pager page={listing.page} pages={listing.pages} hrefFor={hrefFor} />
    </div>
  );
}

export async function IntegrityEntityDetail({
  kind,
  slug,
  page = 1,
}: {
  kind: IntegrityKind;
  slug: string;
  page?: number;
}) {
  const entity = await entityBySlug(kind, slug);
  if (!entity) notFound();
  const papers = await papersForEntity(entity);
  const listing = paginate(papers, page);
  if (page > 1 && (page !== listing.page || page > listing.pages)) notFound();
  const name = displayName(kind, entity.slug, entity.name);
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Integrity', path: '/integrity/' },
    { name: KIND_LABEL[kind], path: `/integrity/${kind}/` },
    { name, path: `/integrity/${kind}/${entity.slug}/` },
  ]);
  const hrefFor = (n: number) =>
    n <= 1
      ? `/integrity/${kind}/${entity.slug}/`
      : `/integrity/${kind}/${entity.slug}/page/${n}/`;

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumb) }}
      />
      <IntegrityBreadcrumb
        items={[
          { href: '/integrity/', label: 'integrity' },
          { href: `/integrity/${kind}/`, label: kind },
          { label: entity.slug },
        ]}
      />
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">
        {name}
      </h1>
      {entity.description ? (
        <p className="mt-3 text-gray-400">{entity.description}</p>
      ) : null}
      <p className="mt-3 text-gray-400">
        {entity.count.toLocaleString()} linked papers.
        {kind === 'authors'
          ? ' Author pages use the name string recorded in the source data and can collide across people.'
          : ''}
        {kind === 'institutions'
          ? ' Institution names are normalized from affiliation text and OpenAlex where available.'
          : ''}
      </p>
      {kind === 'journals' && entity.publisherSlug ? (
        <p className="mt-2 text-sm text-gray-500">
          Publisher:{' '}
          <Link
            href={`/integrity/publishers/${entity.publisherSlug}/`}
            className="text-red-400 hover:text-red-300"
          >
            {entity.publisher}
          </Link>
        </p>
      ) : null}
      <IntegrityNotice />
      <div className="mt-8">
        <PaperList papers={listing.rows} />
      </div>
      <Pager page={listing.page} pages={listing.pages} hrefFor={hrefFor} />
    </div>
  );
}
