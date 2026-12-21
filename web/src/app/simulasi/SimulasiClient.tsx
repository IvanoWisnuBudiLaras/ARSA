'use client';

import { Button } from '@/lib/components/Button';
import { useNavigationState } from '@/lib/components/NavigationState';

export function SimulasiClient() {
	const { portions, setPortions } = useNavigationState();

	return (
		<section className="panel simulation-panel" aria-labelledby="simulasi-heading">
			<div className="panel-head">
				<h1 id="simulasi-heading">Draf jumlah porsi</h1>
				<p className="panel-desc">
					Isi jumlah yang ingin Anda coba. Draf tetap ada saat berpindah ke Risiko lalu
					kembali.
				</p>
			</div>

			<div className="field">
				<label className="field-label" htmlFor="jumlah-porsi">
					Jumlah porsi
				</label>
				<div className="field-control">
					<input
						id="jumlah-porsi"
						className="field-input tabular-num"
						type="number"
						inputMode="numeric"
						min={0}
						step={1}
						value={portions}
						onChange={(event) => setPortions(event.target.value)}
						aria-describedby="jumlah-porsi-helper"
					/>
					<span className="field-unit field-unit-suffix" aria-hidden="true">
						porsi
					</span>
				</div>
				<p id="jumlah-porsi-helper" className="field-helper">
					Perkiraan belum dihitung karena data harga dan biaya usaha belum terhubung.
				</p>
			</div>

			<div className="form-actions">
				<Button href="/risiko" variant="primary">
					Buka Risiko
				</Button>
				<Button href="/" variant="ghost">
					Kembali ke Usaha
				</Button>
			</div>
		</section>
	);
}
