'use client';

import { useState, type FormEvent } from 'react';
import type {
	EvaluationAdapter,
	EvaluationSubmission,
	RecommendationEvaluationContext
} from '@/lib/contracts/evaluation';
import { Button } from './Button';
import { NumberField } from './NumberField';
import { formatRupiah, formatRupiahDelta } from '@/lib/utils/format';

type EvaluationPreview = Omit<EvaluationSubmission, 'useForRecommendations'>;

interface EvaluationFormProps {
	context: RecommendationEvaluationContext;
	adapter: Pick<EvaluationAdapter, 'saveOutcome'>;
}

export function EvaluationForm({ context, adapter }: EvaluationFormProps) {
	const [periodId, setPeriodId] = useState(context.periodId);
	const [executionStatus, setExecutionStatus] = useState<'completed' | 'not-completed' | ''>('');
	const [actualCash, setActualCash] = useState('');
	const [preview, setPreview] = useState<EvaluationPreview | null>(null);
	const [showConfirmation, setShowConfirmation] = useState(false);
	const [formError, setFormError] = useState('');
	const [saveError, setSaveError] = useState('');
	const [isSaving, setIsSaving] = useState(false);
	const [saved, setSaved] = useState(false);

	function invalidateReview() {
		setPreview(null);
		setShowConfirmation(false);
		setSaved(false);
		setSaveError('');
	}

	function review(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setFormError('');
		setSaveError('');
		setShowConfirmation(false);
		setSaved(false);

		if (periodId !== context.periodId) {
			setPreview(null);
			setFormError(`Pilih ${context.periodLabel}, sesuai periode rekomendasi. Draf Anda tetap tersimpan.`);
			return;
		}
		if (executionStatus !== 'completed') {
			setPreview(null);
			setFormError('Tandai bahwa rekomendasi sudah dijalankan sebelum mencatat hasil usaha.');
			return;
		}
		if (actualCash.trim() === '') {
			setPreview(null);
			setFormError('Isi kas akhir yang benar-benar tercatat. Kolom kosong tidak dianggap nol.');
			return;
		}

		const parsedCash = Number(actualCash);
		if (!Number.isSafeInteger(parsedCash) || parsedCash < 0) {
			setPreview(null);
			setFormError('Masukkan kas akhir berupa rupiah utuh mulai dari nol.');
			return;
		}

		setPreview({
			planId: context.planId,
			periodId,
			executionStatus: 'completed',
			actualCash: parsedCash,
			projectedCash: context.projectedCash,
			variance: parsedCash - context.projectedCash
		});
	}

	async function confirmSave(useForRecommendations: boolean) {
		if (!preview || isSaving) return;
		setIsSaving(true);
		setSaveError('');
		try {
			await adapter.saveOutcome({ ...preview, useForRecommendations });
			setSaved(true);
			setShowConfirmation(false);
		} catch (error) {
			setSaveError(
				error instanceof Error
					? error.message
					: 'Hasil belum tersimpan. Draf Anda tetap tersedia; silakan coba lagi.'
			);
		} finally {
			setIsSaving(false);
		}
	}

	return (
		<section className="evaluation-layout" aria-labelledby="evaluation-heading">
			<header className="evaluation-heading-group">
				<p className="eyebrow">{context.businessName} · {context.periodLabel}</p>
				<h1 id="evaluation-heading">Bandingkan rekomendasi dengan hasil usaha</h1>
				<p>
					Catat hasil untuk periode yang sama. Periksa selisihnya sebelum mengizinkan ARSA
					memakai hasil ini untuk saran berikutnya.
				</p>
			</header>

			<div className="evaluation-grid">
				<section className="panel" aria-labelledby="evaluation-form-heading">
					<div className="panel-head">
						<h2 id="evaluation-form-heading">Hasil pelaksanaan</h2>
						<p className="panel-desc">
							Perkiraan kas akhir rekomendasi: <strong>{formatRupiah(context.projectedCash)}</strong>.
						</p>
					</div>

					<form className="evaluation-form" onSubmit={review} noValidate onInput={invalidateReview}>
						<div className="field">
							<label className="field-label" htmlFor="evaluation-period">Minggu hasil usaha</label>
							<input
								id="evaluation-period"
								className="evaluation-input"
								type="week"
								value={periodId}
								onChange={(event) => setPeriodId(event.target.value)}
								aria-describedby="evaluation-period-help"
							/>
							<p className="field-helper" id="evaluation-period-help">
								Harus sama dengan minggu rekomendasi: {context.periodLabel}.
							</p>
						</div>

						<fieldset className="evaluation-status-fieldset">
							<legend className="field-label">Apakah rekomendasi sudah dijalankan?</legend>
							<label className="choice-row">
								<input
									type="radio"
									name="execution-status"
									value="completed"
									checked={executionStatus === 'completed'}
									onChange={() => setExecutionStatus('completed')}
								/>
								<span>Sudah dijalankan</span>
							</label>
							<label className="choice-row">
								<input
									type="radio"
									name="execution-status"
									value="not-completed"
									checked={executionStatus === 'not-completed'}
									onChange={() => setExecutionStatus('not-completed')}
								/>
								<span>Belum dijalankan</span>
							</label>
						</fieldset>

						<NumberField
							id="actual-cash"
							label="Kas akhir yang tercatat"
							unitPrefix="Rp"
							min={0}
							value={actualCash}
							onChange={setActualCash}
							helper="Masukkan uang yang benar-benar tersisa pada akhir minggu."
						/>

						{formError && <p className="form-error" role="alert">{formError}</p>}
						{saveError && <p className="form-error" role="alert">{saveError}</p>}

						<div className="form-actions">
							<Button type="submit" variant="primary">Tinjau perbandingan</Button>
							<Button
								type="button"
								variant="ghost"
								onClick={() => {
									setPeriodId(context.periodId);
									setExecutionStatus('');
									setActualCash('');
									setFormError('');
									setSaveError('');
									setPreview(null);
									setShowConfirmation(false);
									setSaved(false);
								}}
							>
								Kosongkan draf
							</Button>
						</div>
					</form>
				</section>

				<section className="panel evaluation-result" aria-labelledby="evaluation-result-heading">
					<div className="panel-head">
						<h2 id="evaluation-result-heading">Perbandingan</h2>
						<p className="panel-desc">Hasil belum dipakai sebelum Anda mengonfirmasinya.</p>
					</div>

					{preview ? (
						<>
							<dl className="evaluation-metrics">
								<div><dt>Perkiraan kas akhir</dt><dd>{formatRupiah(preview.projectedCash)}</dd></div>
								<div><dt>Kas akhir tercatat</dt><dd>{formatRupiah(preview.actualCash)}</dd></div>
								<div>
									<dt>Selisih dari perkiraan</dt>
									<dd className={preview.variance < 0 ? 'text-critical' : preview.variance > 0 ? 'text-stable' : ''}>
										{formatRupiahDelta(preview.variance)}
									</dd>
								</div>
							</dl>
							<p className="evaluation-explanation" role="status" aria-live="polite">
								Kas akhir {formatRupiah(preview.actualCash)} berbeda {formatRupiahDelta(preview.variance)} dari
								perkiraan {formatRupiah(preview.projectedCash)}.
							</p>
							{!saved && !showConfirmation && (
								<Button type="button" variant="primary" onClick={() => setShowConfirmation(true)}>
									Konfirmasi penggunaan hasil
								</Button>
							)}
							{showConfirmation && (
								<div className="evaluation-confirmation" role="dialog" aria-labelledby="confirm-evaluation-heading">
									<h3 id="confirm-evaluation-heading">Pilih cara menyimpan hasil</h3>
									<p>ARSA akan mencatat kas akhir {formatRupiah(preview.actualCash)} untuk {context.periodLabel}. Anda yang menentukan apakah hasil ini boleh dipakai untuk saran berikutnya.</p>
									<div className="form-actions">
										<Button type="button" variant="secondary" disabled={isSaving} onClick={() => confirmSave(false)}>
											{isSaving ? 'Menyimpan…' : 'Simpan evaluasi saja'}
										</Button>
										<Button type="button" variant="primary" disabled={isSaving} onClick={() => confirmSave(true)}>
											{isSaving ? 'Menyimpan…' : 'Simpan dan gunakan untuk saran'}
										</Button>
										<Button type="button" variant="ghost" onClick={() => setShowConfirmation(false)}>
											Periksa lagi
										</Button>
									</div>
								</div>
							)}
							{saved && <p className="evaluation-success" role="status">Evaluasi tersimpan untuk {context.periodLabel}. Pilihan penggunaan Anda ikut dicatat.</p>}
						</>
					) : (
						<p className="evaluation-placeholder">Isi hasil usaha pada minggu yang sama untuk melihat perbandingan.</p>
					)}
				</section>
			</div>
		</section>
	);
}
