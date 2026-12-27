import type { Metadata } from 'next';
import Link from 'next/link';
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
	return (
		<>
			<DecisionSummary data={planEmpty} />
			<section className="evaluation-entry" aria-labelledby="evaluation-entry-heading">
				<div>
					<h2 id="evaluation-entry-heading">Hasil usaha</h2>
					<p className="panel-desc">
						Catat kas akhir setelah menjalankan rencana yang disetujui.
					</p>
				</div>
				<Link className="arsa-btn arsa-btn-secondary" href="/evaluasi">
					Catat hasil usaha
				</Link>
			</section>
		</>
	);
}
