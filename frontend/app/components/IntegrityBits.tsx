import Link from 'next/link';
import type { IntegrityPaper, IntegrityStatus } from '../lib/integrity';
import { statusLabel } from '../lib/integrity';

export function IntegrityBreadcrumb({
  items,
}: {
  items: Array<{ href?: string; label: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs font-mono uppercase tracking-widest text-gray-500">
      <Link href="/" className="hover:text-gray-300">
        home
      </Link>
      {items.map((item) => (
        <span key={item.label}>
          {' // '}
          {item.href ? (
            <Link href={item.href} className="hover:text-gray-300">
              {item.label}
            </Link>
          ) : (
            item.label
          )}
        </span>
      ))}
    </nav>
  );
}

export function StatusBadge({ status }: { status: IntegrityStatus }) {
  const tone =
    status === 'flagged'
      ? 'border-amber-800 text-amber-300'
      : status === 'expression-of-concern'
        ? 'border-orange-800 text-orange-300'
        : status === 'reinstated'
          ? 'border-emerald-800 text-emerald-300'
          : 'border-red-900 text-red-300';
  return (
    <span className={`inline-flex rounded border px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${tone}`}>
      {statusLabel(status)}
    </span>
  );
}

export function PaperList({ papers }: { papers: IntegrityPaper[] }) {
  if (papers.length === 0) {
    return <p className="text-gray-500">No papers in this slice.</p>;
  }
  return (
    <ul className="divide-y divide-gray-800">
      {papers.map((paper) => (
        <li key={paper.slug} className="py-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={paper.status} />
            {paper.year ? <span className="text-xs text-gray-500">{paper.year}</span> : null}
          </div>
          <Link
            href={`/integrity/papers/${paper.slug}/`}
            className="mt-1 block text-gray-100 hover:text-red-400 font-medium"
          >
            {paper.title}
          </Link>
          <p className="mt-1 text-sm text-gray-500">
            <Link href={`/integrity/journals/${paper.journalSlug}/`} className="hover:text-gray-300">
              {paper.journal}
            </Link>
            {' · '}
            <Link href={`/integrity/publishers/${paper.publisherSlug}/`} className="hover:text-gray-300">
              {paper.publisher}
            </Link>
          </p>
        </li>
      ))}
    </ul>
  );
}

export function Pager({
  page,
  pages,
  hrefFor,
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}) {
  if (pages <= 1) return null;
  return (
    <div className="mt-8 flex items-center gap-4 text-sm text-gray-400">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className="hover:text-gray-100">
          ← Previous
        </Link>
      ) : (
        <span className="text-gray-600">← Previous</span>
      )}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={hrefFor(page + 1)} className="hover:text-gray-100">
          Next →
        </Link>
      ) : (
        <span className="text-gray-600">Next →</span>
      )}
    </div>
  );
}

export function IntegrityNotice() {
  return (
    <p className="mt-4 rounded-md border border-gray-800 bg-gray-900/40 p-4 text-sm text-gray-400">
      Records keep publisher status separate from third-party flags. A flag is
      not a finding of misconduct. Always open the DOI or retraction notice
      before relying on a page.
    </p>
  );
}
