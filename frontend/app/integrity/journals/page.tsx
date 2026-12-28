import type { Metadata } from 'next';
import { IntegrityEntityIndex } from '../../components/IntegrityEntityPages';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Integrity journals',
  description: 'Journals and conferences with retracted papers, expressions of concern, or labeled integrity flags.',
  alternates: { canonical: '/integrity/journals/' },
};

export default function Page() {
  return <IntegrityEntityIndex kind="journals" />;
}
