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
	if (!Number.isFinite(parsed) || parsed < 0) return null;
	return Math.round(parsed);
}

export function UsahaHomeClient() {
	const [summary, setSummary] = useState<DecisionSummaryData>(() =>
		getInitialDecisionSummary()
	);
	const [openingCash, setOpeningCash] = useState('');
	const [reserveLimit, setReserveLimit] = useState('');
	const [fixedCost, setFixedCost] = useState('');
	const [formError, setFormError] = useState('');

	function handleCheck(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const cash = parseNonNegative(openingCash);
		const reserve = parseNonNegative(reserveLimit);
		const fixed = parseNonNegative(fixedCost);

		if (cash === null || reserve === null || fixed === null) {
			setFormError(
				'Isi saldo awal, batas aman kas, dan biaya tetap dengan angka nol atau lebih.'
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
			primaryActionLabel: 'Bandingkan pilihan',
			primaryActionHref: '/risiko'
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

				<form className="form-grid" onSubmit={handleCheck} noValidate>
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
			</section>
		</>
	);
}
