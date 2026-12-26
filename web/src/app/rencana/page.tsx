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
			<section className="panel evaluation-entry" aria-labelledby="evaluation-entry-heading">
				<h2 id="evaluation-entry-heading">Catat hasil setelah menjalankan rekomendasi</h2>
				<p>
					Bandingkan perkiraan dengan kas akhir pada minggu yang sama. Hasil hanya dipakai setelah Anda meninjaunya.
				</p>
				<Link className="arsa-btn arsa-btn-secondary" href="/evaluasi">
					Buka evaluasi hasil
				</Link>
			</section>
		</>
	);
}
