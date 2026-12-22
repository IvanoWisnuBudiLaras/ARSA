'use client';

import { useState } from 'react';
import { Button } from '@/lib/components/Button';
import { useNavigationState } from '@/lib/components/NavigationState';
import { NumberField } from '@/lib/components/NumberField';
import { validateDraftPortions } from '@/lib/utils/navigation';

export function SimulasiClient() {
	const { portions, setPortions } = useNavigationState();
	const [statusMessage, setStatusMessage] = useState('');
	const validation = validateDraftPortions(portions);

	function handleChange(value: string) {
		setStatusMessage('');
		setPortions(value);
	}

	function handleClearDraft() {
		setPortions('');
		setStatusMessage('Draf jumlah porsi dihapus.');
		document.getElementById('jumlah-porsi')?.focus();
	}

	return (
		<section className="panel simulation-panel" aria-labelledby="simulasi-heading">
			<div className="panel-head">
				<h1 id="simulasi-heading">Draf jumlah porsi</h1>
				<p className="panel-desc">
					Isi jumlah yang ingin Anda coba. Draf tetap ada saat berpindah ke Risiko lalu
					kembali.
				</p>
			</div>

			<span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
				{statusMessage}
			</span>

			<NumberField
				id="jumlah-porsi"
				label="Jumlah porsi"
				unitSuffix="porsi"
				min={0}
				step={1}
				value={portions}
				onChange={handleChange}
				helper="Perkiraan belum dihitung karena data harga dan biaya usaha belum terhubung."
				error={validation.error ?? undefined}
				onReset={portions !== '' ? handleClearDraft : undefined}
				resetLabel="Hapus draf"
			/>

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
