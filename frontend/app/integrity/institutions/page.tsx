import type { Metadata } from 'next';
import { IntegrityEntityIndex } from '../../components/IntegrityEntityPages';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Integrity institutions',
  description: 'Institutions appearing on two or more integrity records.',
  alternates: { canonical: '/integrity/institutions/' },
};

export default function Page() {
  return <IntegrityEntityIndex kind="institutions" />;
}
