import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getInitialEarlyWarnings } from '@/lib/adapters/runtime';
import { DecisionSummary } from '@/lib/components/DecisionSummary';
import { EarlyWarningList } from '@/lib/components/EarlyWarningList';
import type { DecisionSummaryData } from '@/lib/contracts/decision';
import { RisikoPageClient } from './RisikoPageClient';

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
	const warnings = getInitialEarlyWarnings();

	return (
		<>
			<DecisionSummary data={riskEmpty} />
			<Suspense fallback={<EarlyWarningList data={warnings} />}>
				<RisikoPageClient data={warnings} />
			</Suspense>
		</>
	);
}
