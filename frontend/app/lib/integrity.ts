/**
 * On-disk integrity wiki corpus. Loaded once per Node process from
 * frontend/data/integrity/*.json.gz produced by scripts/build-integrity-corpus.py.
 */
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, '..', '..', 'data', 'integrity');

export type IntegrityStatus =
  | 'retracted'
  | 'expression-of-concern'
  | 'flagged'
  | 'reinstated';

export type IntegrityPaper = {
  slug: string;
  title: string;
  doi: string;
  status: IntegrityStatus;
  year: number | null;
  retractionYear: number | null;
  retractionDate: string;
  journal: string;
  journalSlug: string;
  publisher: string;
  publisherSlug: string;
  countrySlugs: string[];
  institutionSlugs: string[];
  authorSlugs: string[];
  reasonSlugs: string[];
  collections: string[];
  sources: string[];
  noticeDoi: string;
  articleType: string;
  authors: string[];
  institutions: string[];
  countries: string[];
  reasons: string[];
  rngFinding: string;
  subject: string[];
};

export type IntegrityEntity = {
  slug: string;
  name: string;
  count: number;
  papers: string[];
  publisher?: string;
  publisherSlug?: string;
  description?: string;
};

export type HijackedJournal = {
  slug: string;
  title: string;
  hijackedUrl: string;
  hijackedIssn: string;
  originalTitle: string;
  originalIssn: string;
  originalUrl: string;
};

export type IntegrityMeta = {
  generatedAt: string;
  paperCount: number;
  retractedCount: number;
  flaggedCount: number;
  eocCount: number;
  journalCount: number;
  publisherCount: number;
  institutionCount: number;
  countryCount: number;
  reasonCount: number;
  authorCount: number;
  collectionCount: number;
  hijackedCount: number;
  sources: string[];
};

type Corpus = {
  meta: IntegrityMeta;
  papers: IntegrityPaper[];
  papersBySlug: Map<string, IntegrityPaper>;
  journals: IntegrityEntity[];
  publishers: IntegrityEntity[];
  institutions: IntegrityEntity[];
  countries: IntegrityEntity[];
  reasons: IntegrityEntity[];
  authors: IntegrityEntity[];
  collections: IntegrityEntity[];
  hijacked: HijackedJournal[];
  journalsBySlug: Map<string, IntegrityEntity>;
  publishersBySlug: Map<string, IntegrityEntity>;
  institutionsBySlug: Map<string, IntegrityEntity>;
  countriesBySlug: Map<string, IntegrityEntity>;
  reasonsBySlug: Map<string, IntegrityEntity>;
  authorsBySlug: Map<string, IntegrityEntity>;
  collectionsBySlug: Map<string, IntegrityEntity>;
  hijackedBySlug: Map<string, HijackedJournal>;
};

let cache: Promise<Corpus> | null = null;

async function readGzJson<T>(name: string): Promise<T> {
  const path = resolve(DATA_DIR, name);
  const buf = await readFile(path);
  return JSON.parse(gunzipSync(buf).toString('utf8')) as T;
}

function indexBySlug<T extends { slug: string }>(rows: T[]): Map<string, T> {
  return new Map(rows.map((row) => [row.slug, row]));
}

export function loadIntegrity(): Promise<Corpus> {
  if (cache) return cache;
  cache = (async () => {
    const metaPath = resolve(DATA_DIR, 'meta.json');
    if (!existsSync(metaPath)) {
      throw new Error(`Integrity corpus missing at ${DATA_DIR}`);
    }
    const [
      meta,
      papers,
      journals,
      publishers,
      institutions,
      countries,
      reasons,
      authors,
      collections,
      hijacked,
    ] = await Promise.all([
      readFile(metaPath, 'utf8').then((raw) => JSON.parse(raw) as IntegrityMeta),
      readGzJson<IntegrityPaper[]>('papers.json.gz'),
      readGzJson<IntegrityEntity[]>('journals.json.gz'),
      readGzJson<IntegrityEntity[]>('publishers.json.gz'),
      readGzJson<IntegrityEntity[]>('institutions.json.gz'),
      readGzJson<IntegrityEntity[]>('countries.json.gz'),
      readGzJson<IntegrityEntity[]>('reasons.json.gz'),
      readGzJson<IntegrityEntity[]>('authors.json.gz'),
      readGzJson<IntegrityEntity[]>('collections.json.gz'),
      readGzJson<HijackedJournal[]>('hijacked.json.gz'),
    ]);
    return {
      meta,
      papers,
      papersBySlug: indexBySlug(papers),
      journals,
      publishers,
      institutions,
      countries,
      reasons,
      authors,
      collections,
      hijacked,
      journalsBySlug: indexBySlug(journals),
      publishersBySlug: indexBySlug(publishers),
      institutionsBySlug: indexBySlug(institutions),
      countriesBySlug: indexBySlug(countries),
      reasonsBySlug: indexBySlug(reasons),
      authorsBySlug: indexBySlug(authors),
      collectionsBySlug: indexBySlug(collections),
      hijackedBySlug: indexBySlug(hijacked),
    };
  })();
  return cache;
}

export const PAGE_SIZE = 50;

export function paginate<T>(rows: T[], page: number, size = PAGE_SIZE): {
  page: number;
  pages: number;
  total: number;
  rows: T[];
} {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const safePage = Math.min(Math.max(page, 1), pages);
  const start = (safePage - 1) * size;
  return { page: safePage, pages, total, rows: rows.slice(start, start + size) };
}

export function statusLabel(status: IntegrityStatus): string {
  switch (status) {
    case 'retracted':
      return 'Retracted';
    case 'expression-of-concern':
      return 'Expression of concern';
    case 'flagged':
      return 'Flagged, not retracted';
    case 'reinstated':
      return 'Reinstated';
    default:
      return status;
  }
}

export async function papersFor(
  predicate: (paper: IntegrityPaper) => boolean,
): Promise<IntegrityPaper[]> {
  const { papers } = await loadIntegrity();
  return papers.filter(predicate);
}

export function doiUrl(doi: string): string {
  return doi ? `https://doi.org/${doi}` : '';
}

/** Match scripts/build-integrity-corpus.py slugify(). */
export function integritySlugify(value: string, maxLen = 90): string {
  const text = (value || '')
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return (text.slice(0, maxLen).replace(/-+$/g, '') || 'unknown');
}

export const COLLECTION_LABELS: Record<string, string> = {
  retracted: 'Retracted papers',
  'peer-review': 'Peer-review concerns',
  'paper-mill': 'Paper-mill retractions',
  'paper-mill-corpus': 'Paper-mill DOI corpus',
  'image-concerns': 'Image concerns',
  'expressions-of-concern': 'Expressions of concern',
  'tortured-phrases': 'Tortured phrases',
  'ieee-october-2026': 'IEEE October 2026 retractions',
  'image-sharing': 'Image-sharing corpus',
  'rng-flags-2026': 'RNG flags, December 2026',
  reinstated: 'Reinstated papers',
};

export function collectionLabel(slug: string, fallback?: string): string {
  return COLLECTION_LABELS[slug] ?? fallback ?? slug.replace(/-/g, ' ');
}

export type IntegrityKind =
  | 'journals'
  | 'publishers'
  | 'institutions'
  | 'countries'
  | 'reasons'
  | 'authors'
  | 'collections';

export async function entityBySlug(
  kind: IntegrityKind,
  slug: string,
): Promise<IntegrityEntity | undefined> {
  const corpus = await loadIntegrity();
  switch (kind) {
    case 'journals':
      return corpus.journalsBySlug.get(slug);
    case 'publishers':
      return corpus.publishersBySlug.get(slug);
    case 'institutions':
      return corpus.institutionsBySlug.get(slug);
    case 'countries':
      return corpus.countriesBySlug.get(slug);
    case 'reasons':
      return corpus.reasonsBySlug.get(slug);
    case 'authors':
      return corpus.authorsBySlug.get(slug);
    case 'collections':
      return corpus.collectionsBySlug.get(slug);
  }
}

export async function entitiesFor(kind: IntegrityKind): Promise<IntegrityEntity[]> {
  const corpus = await loadIntegrity();
  return corpus[kind];
}

export async function papersForEntity(entity: IntegrityEntity): Promise<IntegrityPaper[]> {
  const { papersBySlug } = await loadIntegrity();
  const rows: IntegrityPaper[] = [];
  for (const slug of entity.papers) {
    const paper = papersBySlug.get(slug);
    if (paper) rows.push(paper);
  }
  return rows;
}

export async function searchIntegrity(query: string, limit = 100): Promise<IntegrityPaper[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const { papers } = await loadIntegrity();
  const out: IntegrityPaper[] = [];
  for (const paper of papers) {
    const haystack = `${paper.title} ${paper.doi} ${paper.journal} ${paper.publisher} ${paper.authors.join(' ')}`.toLowerCase();
    if (!haystack.includes(q)) continue;
    out.push(paper);
    if (out.length >= limit) break;
  }
  return out;
}
