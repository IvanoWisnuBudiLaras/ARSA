import type { Metadata } from 'next';
import { Button } from '@/lib/components/Button';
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
	return (
		<>
			<DecisionSummary data={riskEmpty} />
			<section className="panel" aria-labelledby="simulasi-risiko-heading">
				<div className="panel-head">
					<h2 id="simulasi-risiko-heading">Siapkan jumlah porsi untuk dicoba</h2>
					<p className="panel-desc">
						Anda dapat menyimpan jumlah porsi sementara sebelum membandingkan pilihan.
						Perkiraan belum tersedia sampai data usaha terhubung.
					</p>
				</div>
				<div className="form-actions">
					<Button href="/simulasi" variant="secondary">
						Buka draf simulasi
					</Button>
				</div>
			</section>
		</>
	);
}
