import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IntegrityBreadcrumb, IntegrityNotice } from '../../../components/IntegrityBits';
import { loadIntegrity } from '../../../lib/integrity';
import { breadcrumbJsonLd, jsonLdString } from '../../../lib/jsonLd';

export const dynamic = 'force-dynamic';

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const { hijackedBySlug } = await loadIntegrity();
  const row = hijackedBySlug.get(slug);
  if (!row) return { title: 'Hijacked journal not found' };
  return {
    title: `${row.title} hijacked journal`,
    description: `Hijacked journal record for ${row.title}. Original title: ${row.originalTitle || 'unknown'}.`,
    alternates: { canonical: `/integrity/hijacked/${row.slug}/` },
  };
}

export default async function HijackedDetailPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const { hijackedBySlug } = await loadIntegrity();
  const row = hijackedBySlug.get(slug);
  if (!row) notFound();
  const breadcrumb = breadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Integrity', path: '/integrity/' },
    { name: 'Hijacked journals', path: '/integrity/hijacked/' },
    { name: row.title, path: `/integrity/hijacked/${row.slug}/` },
  ]);
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumb) }}
      />
      <IntegrityBreadcrumb
        items={[
          { href: '/integrity/', label: 'integrity' },
          { href: '/integrity/hijacked/', label: 'hijacked' },
          { label: row.slug },
        ]}
      />
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">{row.title}</h1>
      <p className="mt-3 text-gray-400">
        This title appears in the Retraction Watch Hijacked Journal Checker. Confirm the ISSN and
        publisher site before treating a URL as the legitimate journal.
      </p>
      <IntegrityNotice />
      <dl className="mt-8 grid gap-4 text-sm">
        {row.hijackedIssn ? (
          <div>
            <dt className="text-xs uppercase tracking-widest text-gray-500">Hijacked ISSN</dt>
            <dd className="mt-1 text-gray-200">{row.hijackedIssn}</dd>
          </div>
        ) : null}
        {row.hijackedUrl ? (
          <div>
            <dt className="text-xs uppercase tracking-widest text-gray-500">Reported hijacked URL</dt>
            <dd className="mt-1">
              <a href={row.hijackedUrl} className="text-red-400 hover:text-red-300" target="_blank" rel="noopener noreferrer">
                {row.hijackedUrl}
              </a>
            </dd>
          </div>
        ) : null}
        {row.originalTitle ? (
          <div>
            <dt className="text-xs uppercase tracking-widest text-gray-500">Original title</dt>
            <dd className="mt-1 text-gray-200">{row.originalTitle}</dd>
          </div>
        ) : null}
        {row.originalIssn ? (
          <div>
            <dt className="text-xs uppercase tracking-widest text-gray-500">Original ISSN</dt>
            <dd className="mt-1 text-gray-200">{row.originalIssn}</dd>
          </div>
        ) : null}
        {row.originalUrl ? (
          <div>
            <dt className="text-xs uppercase tracking-widest text-gray-500">Original URL</dt>
            <dd className="mt-1">
              <a href={row.originalUrl} className="text-red-400 hover:text-red-300" target="_blank" rel="noopener noreferrer">
                {row.originalUrl}
              </a>
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
