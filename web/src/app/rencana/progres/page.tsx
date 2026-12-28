import type { Metadata } from 'next';
import { ExecutionProgress } from '@/lib/components/rencana/ExecutionProgress';

export const metadata: Metadata = {
	title: 'Progres Pelaksanaan — ARSA'
};

export default function ProgresRencanaPage() {
	return <ExecutionProgress />;
}
