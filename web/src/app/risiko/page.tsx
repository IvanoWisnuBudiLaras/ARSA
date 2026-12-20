import type { Metadata } from 'next';
import { DecisionSummary } from '@/lib/components/DecisionSummary';
import type { DecisionSummaryData } from '@/lib/contracts/decision';

export const metadata: Metadata = {
	title: 'Risiko — ARSA'
};

const riskEmpty: DecisionSummaryData = {
	state: 'empty',
	missingFieldLabel:
		'Belum ada kabar harga bahan untuk usaha ini. Lengkapi data usaha terlebih dahulu sebelum memeriksa risiko.',
	missingFieldHref: '/'
};

export default function RisikoPage() {
	return <DecisionSummary data={riskEmpty} />;
}
