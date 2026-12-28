import type { Metadata } from 'next';
import { IntegrityEntityIndex } from '../../components/IntegrityEntityPages';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Integrity publishers',
  description: 'Publishers linked to retracted papers and labeled integrity records.',
  alternates: { canonical: '/integrity/publishers/' },
};

export default function Page() {
  return <IntegrityEntityIndex kind="publishers" />;
}
