import type { Metadata } from 'next';
import { IntegrityEntityIndex } from '../../components/IntegrityEntityPages';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Integrity countries',
  description: 'Countries linked from integrity records.',
  alternates: { canonical: '/integrity/countries/' },
};

export default function Page() {
  return <IntegrityEntityIndex kind="countries" />;
}
