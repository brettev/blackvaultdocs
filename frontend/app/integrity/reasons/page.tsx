import type { Metadata } from 'next';
import { IntegrityEntityIndex } from '../../components/IntegrityEntityPages';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Integrity reasons',
  description: 'Recorded retraction and integrity reasons.',
  alternates: { canonical: '/integrity/reasons/' },
};

export default function Page() {
  return <IntegrityEntityIndex kind="reasons" />;
}
