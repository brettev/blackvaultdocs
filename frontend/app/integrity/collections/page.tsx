import type { Metadata } from 'next';
import { IntegrityEntityIndex } from '../../components/IntegrityEntityPages';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Integrity collections',
  description: 'Thematic collections in the paper integrity wiki, including 2026 waves.',
  alternates: { canonical: '/integrity/collections/' },
};

export default function Page() {
  return <IntegrityEntityIndex kind="collections" />;
}
