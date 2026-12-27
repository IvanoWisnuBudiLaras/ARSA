import type { Metadata } from 'next';
import { Button } from '@/lib/components/Button';

export const metadata: Metadata = {
	title: 'Halaman tidak ditemukan — ARSA'
};

export default function NotFoundPage() {
	return (
		<section className="panel" aria-labelledby="not-found-heading">
			<div className="panel-head">
				<h1 id="not-found-heading">Halaman ini tidak tersedia</h1>
				<p className="panel-desc">
					Alamat yang dibuka tidak ditemukan. Anda dapat kembali ke bagian Usaha.
				</p>
			</div>
			<div className="form-actions">
				<Button href="/" variant="primary">
					Kembali ke Usaha
				</Button>
			</div>
		</section>
	);
}
