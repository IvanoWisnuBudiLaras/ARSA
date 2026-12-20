import type { Metadata } from 'next';
import { DecisionSummary } from '@/lib/components/DecisionSummary';
import type { DecisionSummaryData } from '@/lib/contracts/decision';

export const metadata: Metadata = {
	title: 'Rencana — ARSA'
};

const planEmpty: DecisionSummaryData = {
	state: 'empty',
	missingFieldLabel:
		'Belum ada rencana yang disetujui. Periksa sisa uang dan bandingkan pilihan dari bagian Usaha terlebih dahulu.',
	missingFieldHref: '/'
};

export default function RencanaPage() {
	return <DecisionSummary data={planEmpty} />;
}
