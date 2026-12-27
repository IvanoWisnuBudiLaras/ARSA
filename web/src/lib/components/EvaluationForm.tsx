'use client';

import React, { useId, useState, type FormEvent } from 'react';
import type {
	EvaluationAdapter,
	EvaluationContext,
	EvaluationDraft,
	EvaluationPreview
} from '$lib/contracts/evaluation';
import { formatRupiah, formatRupiahDelta } from '$lib/utils/format';
import { periodWeekFromStart, validateEvaluationDraft } from '$lib/utils/evaluation';
import { Button } from './Button';

interface EvaluationFormProps {
	context: EvaluationContext;
	adapter: Pick<EvaluationAdapter, 'saveOutcome'>;
}

const EMPTY_DRAFT: EvaluationDraft = {
	periodWeek: '',
	executionStatus: '',
	actualCash: '',
	allowMemory: false
};

export function EvaluationForm({ context, adapter }: EvaluationFormProps) {
	const id = useId();
	const periodId = `${id}-period`;
	const executionId = `${id}-execution`;
	const actualCashId = `${id}-actual-cash`;
	const [draft, setDraft] = useState<EvaluationDraft>({
		...EMPTY_DRAFT,
		periodWeek: periodWeekFromStart(context.periodStart) ?? ''
	});
	const [errors, setErrors] = useState<
		Partial<Record<'periodWeek' | 'executionStatus' | 'actualCash' | 'form', string>>
	>({});
	const [preview, setPreview] = useState<EvaluationPreview | null>(null);
	const [saveError, setSaveError] = useState('');
	const [isSaving, setIsSaving] = useState(false);
	const [saved, setSaved] = useState(false);

	function updateDraft(patch: Partial<EvaluationDraft>, invalidatePreview = true) {
		if (saved) return;
		setDraft((current) => ({ ...current, ...patch }));
		setErrors({});
		setSaveError('');
		setSaved(false);
		if (invalidatePreview) setPreview(null);
	}

	function review(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (isSaving || saved) return;
		setSaveError('');
		setSaved(false);

		const result = validateEvaluationDraft(context, draft);
		if (!result.valid) {
			setErrors(result.errors);
			setPreview(null);
			const firstInvalidField = result.errors.periodWeek
				? periodId
				: result.errors.executionStatus
					? executionId
					: result.errors.actualCash
						? actualCashId
						: null;
			if (firstInvalidField) {
				document.getElementById(firstInvalidField)?.focus();
			}
			return;
		}

		setErrors({});
		setPreview(result.preview);
	}

	async function confirmSave() {
		if (!preview || isSaving || saved) return;
		setIsSaving(true);
		setSaveError('');

		try {
			await adapter.saveOutcome({
				...preview.submission,
				allow_memory: preview.submission.executed && draft.allowMemory
			});
			setSaved(true);
		} catch {
			setSaveError('Hasil belum tersimpan. Isian tetap ada, silakan coba lagi.');
		} finally {
			setIsSaving(false);
		}
	}

	const executed = draft.executionStatus === 'executed';
	const periodErrorId = `${periodId}-error`;
	const executionErrorId = `${executionId}-error`;
	const actualCashErrorId = `${actualCashId}-error`;
	return (
		<section className="evaluation-layout" aria-labelledby={`${id}-heading`}>
			<header className="evaluation-heading">
				<p className="business-name">{context.businessName}</p>
				<h1 id={`${id}-heading`}>Catat hasil usaha</h1>
				<p className="evaluation-intro-copy">
					Bandingkan kas yang tercatat dengan perkiraan rencana pada minggu yang sama.
				</p>
			</header>

			<div className="evaluation-grid">
				<section className="panel evaluation-panel" aria-labelledby={`${id}-form-heading`}>
					<div className="panel-head">
						<h2 id={`${id}-form-heading`}>Hasil pelaksanaan</h2>
						<p className="panel-desc">
							Perkiraan kas akhir: <strong>{formatRupiah(context.projectedCash)}</strong>
						</p>
					</div>

					<form className="evaluation-form" onSubmit={review} noValidate>
						<div className="field">
							<label className="field-label" htmlFor={periodId}>
								Minggu hasil usaha <span className="field-required">(wajib)</span>
							</label>
							<input
								id={periodId}
								className="evaluation-input"
								type="week"
								value={draft.periodWeek}
								onChange={(event) => updateDraft({ periodWeek: event.target.value })}
								aria-invalid={Boolean(errors.periodWeek)}
								aria-describedby={
									errors.periodWeek ? `${periodErrorId} ${periodId}-help` : `${periodId}-help`
								}
								required
								disabled={isSaving || saved}
							/>
							<p className="field-helper" id={`${periodId}-help`}>
								Pilih minggu yang sama dengan rencana.
							</p>
							{errors.periodWeek && (
								<p className="field-error" id={periodErrorId} role="alert">
									{errors.periodWeek}
								</p>
							)}
						</div>

						<fieldset
							className="evaluation-status-fieldset"
							aria-describedby={errors.executionStatus ? executionErrorId : undefined}
							aria-invalid={Boolean(errors.executionStatus)}
						>
							<legend className="field-label">
								Apakah rekomendasi dijalankan? <span className="field-required">(wajib)</span>
							</legend>
							<label className="evaluation-choice" htmlFor={`${executionId}-yes`}>
								<input
									id={`${executionId}-yes`}
									type="radio"
									name={executionId}
									value="executed"
									checked={draft.executionStatus === 'executed'}
									onChange={() => updateDraft({ executionStatus: 'executed' })}
									aria-invalid={Boolean(errors.executionStatus)}
									required
									disabled={isSaving || saved}
								/>
								<span>Ya, dijalankan</span>
							</label>
							<label className="evaluation-choice" htmlFor={`${executionId}-no`}>
								<input
									id={`${executionId}-no`}
									type="radio"
									name={executionId}
									value="not-executed"
									checked={draft.executionStatus === 'not-executed'}
									onChange={() =>
										updateDraft({ executionStatus: 'not-executed', allowMemory: false })
									}
									aria-invalid={Boolean(errors.executionStatus)}
									required
									disabled={isSaving || saved}
								/>
								<span>Tidak dijalankan</span>
							</label>
							{errors.executionStatus && (
								<p className="field-error" id={executionErrorId} role="alert">
									{errors.executionStatus}
								</p>
							)}
						</fieldset>

						<div className="field">
							<label className="field-label" htmlFor={actualCashId}>
								Kas akhir yang tercatat
								{executed && <span className="field-required"> (wajib)</span>}
							</label>
							<div className={errors.actualCash ? 'field-control has-error' : 'field-control'}>
								<span className="field-unit" aria-hidden="true">
									Rp
								</span>
								<input
									id={actualCashId}
									className="field-input tabular-num"
									type="number"
									inputMode="numeric"
									step="1"
									value={draft.actualCash}
									onChange={(event) => updateDraft({ actualCash: event.target.value })}
									disabled={!executed || isSaving || saved}
									required={executed}
									aria-invalid={Boolean(errors.actualCash)}
									aria-describedby={
										errors.actualCash ? actualCashErrorId : `${actualCashId}-help`
									}
								/>
							</div>
							<p className="field-helper" id={`${actualCashId}-help`}>
								{executed
									? 'Masukkan kas akhir pada penghujung minggu.'
									: 'Kas akhir tidak diminta karena rekomendasi tidak dijalankan.'}
							</p>
							{errors.actualCash && (
								<p className="field-error" id={actualCashErrorId} role="alert">
									{errors.actualCash}
								</p>
							)}
						</div>

						{errors.form && (
							<p className="form-error" role="alert">
								{errors.form}
							</p>
						)}
						{saveError && (
							<p className="form-error" role="alert">
								{saveError}
							</p>
						)}

						<div className="form-actions">
							<Button type="submit" variant="primary" disabled={isSaving || saved}>
								Tinjau hasil
							</Button>
						</div>
					</form>
				</section>

				<aside className="panel evaluation-panel" aria-labelledby={`${id}-preview-heading`}>
					<div className="panel-head">
						<h2 id={`${id}-preview-heading`}>Perbandingan</h2>
						<p className="panel-desc">Hasil belum disimpan atau dipakai sebelum Anda mengonfirmasi.</p>
					</div>

					{preview ? (
						<div className="evaluation-preview" aria-live="polite" aria-atomic="true">
							{preview.submission.executed ? (
								<>
									<dl className="evaluation-metrics">
										<div>
											<dt>Perkiraan kas akhir</dt>
											<dd>{formatRupiah(context.projectedCash)}</dd>
										</div>
										<div>
											<dt>Kas akhir tercatat</dt>
											<dd>{formatRupiah(preview.submission.actual_cash ?? 0)}</dd>
										</div>
										<div>
											<dt>Selisih dari perkiraan</dt>
											<dd>
												{formatRupiahDelta(preview.forecastDelta ?? 0)}
											</dd>
										</div>
										<div>
											<dt>Selisih dari batas aman</dt>
											<dd>{formatRupiahDelta(preview.reserveGap ?? 0)}</dd>
										</div>
									</dl>
									<label className="evaluation-consent" htmlFor={`${id}-allow-memory`}>
										<input
											id={`${id}-allow-memory`}
											type="checkbox"
											checked={draft.allowMemory}
											onChange={(event) =>
												updateDraft({ allowMemory: event.target.checked }, false)
											}
											disabled={!executed || isSaving || saved}
										/>
										<span>Izinkan hasil ini digunakan untuk saran di usaha ini.</span>
									</label>
									<p className="field-helper">
										Pilihan ini tidak mengubah catatan hasil usaha.
									</p>
								</>
							) : (
								<p>
									Rekomendasi tidak dijalankan. Status ini akan dicatat tanpa membandingkan kas aktual.
								</p>
							)}

							{saved ? (
								<p className="evaluation-success" role="status">
									Hasil tersimpan untuk minggu {draft.periodWeek}.
								</p>
							) : (
								<div className="form-actions">
									<Button
										type="button"
										variant="primary"
										onClick={confirmSave}
										disabled={isSaving}
									>
										{isSaving
											? 'Menyimpan…'
											: preview.submission.executed
												? 'Konfirmasi dan simpan hasil'
												: 'Konfirmasi tidak dijalankan'}
									</Button>
								</div>
							)}
						</div>
					) : (
						<p className="evaluation-placeholder">
							Isi minggu, status pelaksanaan, dan kas akhir untuk meninjau hasil.
						</p>
					)}
				</aside>
			</div>
		</section>
	);
}
