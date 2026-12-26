import type { Metadata } from 'next';
import { EvaluationPageClient } from '../EvaluationPageClient';

export const metadata: Metadata = {
	title: 'Evaluasi hasil — ARSA'
};

export default function EvaluationPage() {
	return <EvaluationPageClient />;
}
