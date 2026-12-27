import type { Metadata } from 'next';
import { EvaluationPageClient } from '@/lib/components/EvaluationPageClient';

export const metadata: Metadata = {
	title: 'Evaluasi hasil | ARSA'
};

export default function EvaluasiPage() {
	return <EvaluationPageClient state={{ state: 'empty' }} />;
}
