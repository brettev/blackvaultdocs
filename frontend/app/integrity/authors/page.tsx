import type { Metadata } from 'next';
import { IntegrityEntityIndex } from '../../components/IntegrityEntityPages';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Integrity authors',
  description: 'Author name strings appearing on three or more integrity records.',
  alternates: { canonical: '/integrity/authors/' },
};

export default function Page() {
  return <IntegrityEntityIndex kind="authors" />;
}
