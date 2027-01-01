import type { Metadata } from 'next';
import { BusinessMemoryPanel } from '@/lib/components/memori/BusinessMemoryPanel';

export const metadata: Metadata = {
	title: 'Memori Usaha — ARSA'
};

export default function MemoriPage() {
	return <BusinessMemoryPanel />;
}
