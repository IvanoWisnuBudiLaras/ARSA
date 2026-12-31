'use client';

import { useState, type FormEvent } from 'react';
import { getInitialDecisionSummary } from '@/lib/adapters/runtime';
import { Button } from '@/lib/components/Button';
import { DecisionSummary } from '@/lib/components/DecisionSummary';
import { NumberField } from '@/lib/components/NumberField';
import type { DecisionSummaryData } from '@/lib/contracts/decision';

function parseNonNegative(raw: string): number | null {
	if (raw.trim() === '') return null;
	const parsed = Number(raw);
	if (!Number.isSafeInteger(parsed) || parsed < 0) return null;
	return parsed;
}

export function UsahaHomeClient() {
	const [summary, setSummary] = useState<DecisionSummaryData>(() =>
		getInitialDecisionSummary()
	);
	const [openingCash, setOpeningCash] = useState('');
	const [reserveLimit, setReserveLimit] = useState('');
	const [fixedCost, setFixedCost] = useState('');
	const [formError, setFormError] = useState('');

	function invalidateSummary() {
		setFormError('');
		if (summary.state === 'ready') setSummary(getInitialDecisionSummary());
	}

	function handleCheck(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const cash = parseNonNegative(openingCash);
		const reserve = parseNonNegative(reserveLimit);
		const fixed = parseNonNegative(fixedCost);

		if (cash === null || reserve === null || fixed === null) {
			setFormError(
				'Periksa ketiga isian. Gunakan rupiah utuh mulai dari nol, tanpa titik atau koma.'
			);
			return;
		}

		setFormError('');
		setSummary({
			state: 'ready',
			periodLabel: 'Minggu ini',
			projectedCash: cash - fixed,
			reserveLimit: reserve,
			baselineCash: cash,
			cause: 'Perkiraan awal berdasarkan saldo awal dikurangi biaya tetap.',
			confidenceLabel: 'Data diisi langsung oleh pemilik',
			primaryActionLabel: 'Ubah angka',
			primaryActionHref: '#mulai-usaha'
		});
	}

	function handleReset() {
		setOpeningCash('');
		setReserveLimit('');
		setFixedCost('');
		setFormError('');
		setSummary(getInitialDecisionSummary());
	}

	return (
		<>
			<DecisionSummary data={summary} />

			<section id="mulai-usaha" className="panel" aria-labelledby="mulai-heading">
				<div className="panel-head">
					<h2 id="mulai-heading">Isian cepat sisa uang minggu ini</h2>
					<p className="panel-desc">
						Gunakan angka dari catatan Anda. Kolom kosong tidak dianggap nol.
					</p>
				</div>

				<form className="form-grid" onSubmit={handleCheck} onInput={invalidateSummary} noValidate>
					<NumberField
						id="saldo-awal"
						label="Saldo awal"
						unitPrefix="Rp"
						min={0}
						required
						value={openingCash}
						onChange={setOpeningCash}
						helper="Uang tunai yang tersedia di awal minggu."
					/>
					<NumberField
						id="batas-aman"
						label="Batas aman kas"
						unitPrefix="Rp"
						min={0}
						required
						value={reserveLimit}
						onChange={setReserveLimit}
						helper="Uang minimal yang ingin disisakan untuk belanja berikutnya."
					/>
					<NumberField
						id="biaya-tetap"
						label="Biaya tetap minggu ini"
						unitPrefix="Rp"
						min={0}
						required
						value={fixedCost}
						onChange={setFixedCost}
						helper="Contoh: sewa tempat, listrik, atau gaji tetap."
					/>

					{formError && (
						<p className="form-error" role="alert">
							{formError}
						</p>
					)}

					<div className="form-actions">
						<Button type="submit" variant="primary">
							Hitung sisa uang
						</Button>
						<Button type="button" variant="ghost" onClick={handleReset}>
							Kosongkan isian
						</Button>
					</div>
				</form>

				<div className="panel-link-row">
					<p className="panel-desc">
						Ingin mencatat periode, produk, bahan, dan pemasok secara lengkap?
					</p>
					<Button variant="secondary" href="/onboarding">
						Catat kondisi awal usaha
					</Button>
				</div>
			</section>
		</>
	);
}
