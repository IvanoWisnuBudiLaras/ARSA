'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { httpSimulationParameterAdapter } from '@/lib/adapters/simulation-parameters';
import { Button } from '@/lib/components/Button';
import { NumberField } from '@/lib/components/NumberField';
import type {
	SimulationParameterAdapter,
	SimulationParameterContext,
	SimulationParameterErrors,
	SimulationParameterField,
	SimulationParameterInputDraft,
	SimulationParameterResult,
	SimulationParameterValues
} from '@/lib/contracts/simulation-parameters';
import {
	formatRupiah,
	formatSignedRupiah,
	isLatestRequestId,
	toInputDraft,
	validateSimulationParameters
} from '@/lib/utils/simulation-parameters';
import './simulation-parameters.css';

interface SimulationParametersProps {
	adapter?: SimulationParameterAdapter;
}

type LoadState = 'loading' | 'ready' | 'error';
type CalcState = 'idle' | 'calculating' | 'error';

export function SimulationParameters({
	adapter = httpSimulationParameterAdapter
}: SimulationParametersProps) {
	const [loadState, setLoadState] = useState<LoadState>('loading');
	const [loadError, setLoadError] = useState<string>('');
	const [context, setContext] = useState<SimulationParameterContext | null>(null);
	const [draft, setDraft] = useState<SimulationParameterInputDraft>({
		unitPrice: '',
		volume: '',
		unitMaterialCost: ''
	});
	const [errors, setErrors] = useState<SimulationParameterErrors>({});
	const [result, setResult] = useState<SimulationParameterResult | null>(null);
	const [calcState, setCalcState] = useState<CalcState>('idle');
	const [calcError, setCalcError] = useState<string>('');

	const requestIdRef = useRef(0);
	const latestValidParamsRef = useRef<SimulationParameterValues | null>(null);

	const runCalculation = useCallback(
		async (values: SimulationParameterValues) => {
			const nextRequestId = ++requestIdRef.current;
			latestValidParamsRef.current = values;
			setCalcState('calculating');
			setCalcError('');

			try {
				const nextResult = await adapter.recalculate(values);
				if (!isLatestRequestId(nextRequestId, requestIdRef.current)) {
					return;
				}
				setResult(nextResult);
				setCalcState('idle');
			} catch (error) {
				if (!isLatestRequestId(nextRequestId, requestIdRef.current)) {
					return;
				}
				setCalcState('error');
				setCalcError(
					error instanceof Error
						? error.message
						: 'Perhitungan belum dapat diproses. Nilai acuan sebelumnya tetap disimpan.'
				);
			}
		},
		[adapter]
	);

	const loadInitialContext = useCallback(async () => {
		setLoadState('loading');
		setLoadError('');
		try {
			const data = await adapter.loadContext();
			setContext(data);
			setDraft(toInputDraft(data.initialParameters));
			setErrors({});
			setLoadState('ready');
			void runCalculation(data.initialParameters);
		} catch (error) {
			setLoadState('error');
			setLoadError(
				error instanceof Error
					? error.message
					: 'Tidak bisa memuat angka acuan saat ini. Silakan coba lagi.'
			);
		}
	}, [adapter, runCalculation]);

	useEffect(() => {
		void loadInitialContext();
	}, [loadInitialContext]);

	function handleFieldChange(field: SimulationParameterField, value: string) {
		const nextDraft: SimulationParameterInputDraft = {
			...draft,
			[field]: value
		};
		setDraft(nextDraft);

		// Invalidate any in-flight request before checking draft validity so stale
		// responses or errors from an earlier input cannot overwrite the current state.
		requestIdRef.current += 1;

		const validation = validateSimulationParameters(nextDraft);
		setErrors(validation.errors);

		if (validation.valid && validation.values) {
			void runCalculation(validation.values);
		} else {
			setCalcState('idle');
			setCalcError('');
		}
	}

	function handleFieldReset(field: SimulationParameterField) {
		if (!context) return;
		handleFieldChange(field, String(context.initialParameters[field]));
	}

	function handleRestoreAll() {
		if (!context) return;
		const initial = context.initialParameters;
		setDraft(toInputDraft(initial));
		setErrors({});
		setCalcError('');
		void runCalculation(initial);
	}

	function handleRetryCalculation() {
		const validation = validateSimulationParameters(draft);
		setErrors(validation.errors);
		if (validation.valid && validation.values) {
			void runCalculation(validation.values);
		}
	}

	if (loadState === 'loading') {
		return (
			<section className="sp-shell" aria-busy="true" aria-label="Memuat parameter simulasi">
				<header className="sp-header">
					<h1 className="sp-title">Parameter simulasi</h1>
					<p className="sp-subtitle">Memuat angka acuan usaha Anda…</p>
				</header>
				<div className="sp-panel sp-state-card">
					<p>Sedang menyiapkan data kas dan harga bahan terakhir.</p>
				</div>
			</section>
		);
	}

	if (loadState === 'error' || !context) {
		return (
			<section className="sp-shell" aria-label="Gagal memuat parameter simulasi">
				<header className="sp-header">
					<h1 className="sp-title">Parameter simulasi</h1>
					<p className="sp-subtitle">Angka acuan belum dapat dimuat.</p>
				</header>
				<div className="sp-panel sp-state-card" role="alert">
					<p className="sp-state-title">Data belum tersedia</p>
					<p className="sp-state-copy">
						{loadError || 'Periksa koneksi Anda lalu muat ulang halaman.'}
					</p>
					<div className="sp-state-actions">
						<Button variant="primary" onClick={() => void loadInitialContext()}>
							Coba muat ulang
						</Button>
					</div>
				</div>
			</section>
		);
	}

	const comparisonParams = latestValidParamsRef.current ?? context.initialParameters;
	const matchesRiskScenario =
		comparisonParams.unitPrice === context.risk.unitPrice &&
		comparisonParams.volume === context.risk.volume &&
		comparisonParams.unitMaterialCost === context.risk.unitMaterialCost;
	const canUseRiskFallback = !result && matchesRiskScenario;
	const currentCash = result ? result.closingCash : canUseRiskFallback ? context.risk.closingCash : null;
	const currentGap = result ? result.reserveGap : canUseRiskFallback ? context.risk.reserveGap : null;
	const hasErrors = Object.keys(errors).length > 0;
	const isDirty =
		draft.unitPrice !== String(context.initialParameters.unitPrice) ||
		draft.volume !== String(context.initialParameters.volume) ||
		draft.unitMaterialCost !== String(context.initialParameters.unitMaterialCost);

	const gapToneClass = currentGap === null ? '' : currentGap < 0 ? 'is-negative' : 'is-positive';

	// Visual scale centered around the reserve limit so owners see the gap immediately.
	const minScale = Math.min(
		context.risk.closingCash,
		currentCash ?? context.risk.closingCash,
		context.baseline.reserveLimit
	) - 50000;
	const maxScale = Math.max(
		context.baseline.closingCash,
		currentCash ?? context.baseline.closingCash,
		context.baseline.reserveLimit
	) + 50000;
	const span = Math.max(1, maxScale - minScale);
	const toPercent = (value: number) => Math.max(0, Math.min(100, ((value - minScale) / span) * 100));

	const currentPct = currentCash === null ? 0 : toPercent(currentCash);
	const reservePct = toPercent(context.baseline.reserveLimit);

	return (
		<section className="sp-shell" aria-label="Parameter simulasi interaktif">
			<header className="sp-header">
				<h1 className="sp-title">Parameter simulasi</h1>
				<p className="sp-subtitle">
					{context.businessName} · {context.periodLabel}
				</p>
			</header>

			<div className="sp-summary-band" aria-label="Ringkasan kas">
				<div className="sp-summary-grid">
					<div className="sp-metric">
						<p className="sp-metric-label">Kondisi acuan</p>
						<p className="sp-metric-value tabular-num">
							{formatRupiah(context.baseline.closingCash)}
						</p>
						<p className="sp-metric-meta tabular-num">
							{formatSignedRupiah(context.baseline.reserveGap)} dari batas aman
						</p>
					</div>

					<div className="sp-metric">
						<p className="sp-metric-label">Tanpa tindakan</p>
						<p className="sp-metric-value tabular-num">
							{formatRupiah(context.risk.closingCash)}
						</p>
						<p className="sp-metric-meta is-negative tabular-num">
							{formatSignedRupiah(context.risk.reserveGap)} dari batas aman
						</p>
					</div>

					<div className="sp-metric sp-metric-focus" aria-live="polite">
						<div className="sp-metric-label-row">
							<p className="sp-metric-label">Kas akhir terbaru</p>
							{calcState === 'calculating' && (
								<span className="sp-status-dot-label">Menghitung…</span>
							)}
						</div>
						<p
							className="sp-metric-value sp-metric-value-lg tabular-num"
							data-testid="latest-closing-cash"
						>
							{currentCash === null ? 'Menunggu perhitungan' : formatRupiah(currentCash)}
						</p>
						<p className={`sp-metric-meta tabular-num sp-icon-line ${gapToneClass}`}>
							{currentGap === null ? (
								<span>Angka percobaan berbeda dari skenario tanpa tindakan.</span>
							) : (
								<>
									{currentGap < 0 ? (
										<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
											<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
											<path d="M12 9v4" />
											<path d="M12 17h.01" />
										</svg>
									) : (
										<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
											<circle cx="12" cy="12" r="9" />
											<path d="m9 12 2 2 4-4" />
										</svg>
									)}
									<span>
										{currentGap < 0
											? `Kurang ${formatRupiah(Math.abs(currentGap))} dari batas aman`
											: `Lebih ${formatRupiah(currentGap)} di atas batas aman`}
									</span>
								</>
							)}
						</p>
					</div>
				</div>

				<div className="sp-meter" aria-hidden="true">
					<div className="sp-meter-track">
						<div
							className={`sp-meter-fill ${gapToneClass}`}
							style={{ width: `${currentPct}%` }}
						/>
						<div
							className="sp-meter-reserve"
							style={{ left: `${reservePct}%` }}
						/>
					</div>
					<div className="sp-meter-labels tabular-num">
						<span>
							{currentCash === null
								? 'Kas terbaru menunggu perhitungan'
								: `Kas terbaru ${formatRupiah(currentCash)}`}
						</span>
						<span>Batas aman {formatRupiah(context.baseline.reserveLimit)}</span>
					</div>
				</div>
			</div>

			<div className="sp-grid">
				<div className="sp-panel sp-form-panel">
					<div className="sp-panel-head">
						<h2 className="sp-panel-title sp-icon-line">
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#075985" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
								<line x1="4" x2="20" y1="7" y2="7" />
								<circle cx="9" cy="7" r="2.25" fill="#ffffff" />
								<line x1="4" x2="20" y1="17" y2="17" />
								<circle cx="15" cy="17" r="2.25" fill="#ffffff" />
							</svg>
							<span>Atur angka percobaan</span>
						</h2>
						<p className="sp-panel-desc">
							Ubah harga jual, perkiraan terjual, atau biaya bahan. Nilai acuan di atas
							tetap tersimpan sebagai pembanding.
						</p>
					</div>

					<form
						className="sp-form"
						noValidate
						onSubmit={(event) => {
							event.preventDefault();
							const validation = validateSimulationParameters(draft);
							setErrors(validation.errors);
							if (validation.valid && validation.values) {
								void runCalculation(validation.values);
							}
						}}
					>
						<NumberField
							id="harga-jual"
							label="Harga jual per porsi"
							value={draft.unitPrice}
							onChange={(value) => handleFieldChange('unitPrice', value)}
							unitPrefix="Rp"
							min={0}
							step={100}
							required
							helper={`Nilai awal: ${formatRupiah(context.initialParameters.unitPrice)}`}
							error={errors.unitPrice}
							onReset={
								draft.unitPrice !== String(context.initialParameters.unitPrice)
									? () => handleFieldReset('unitPrice')
									: undefined
							}
							resetLabel="Kembalikan"
						/>

						<NumberField
							id="volume-terjual"
							label="Perkiraan porsi terjual"
							value={draft.volume}
							onChange={(value) => handleFieldChange('volume', value)}
							unitSuffix="porsi"
							min={0}
							step={1}
							required
							helper={`Nilai awal: ${context.initialParameters.volume} porsi`}
							error={errors.volume}
							onReset={
								draft.volume !== String(context.initialParameters.volume)
									? () => handleFieldReset('volume')
									: undefined
							}
							resetLabel="Kembalikan"
						/>

						<NumberField
							id="biaya-bahan"
							label="Biaya bahan per porsi"
							value={draft.unitMaterialCost}
							onChange={(value) => handleFieldChange('unitMaterialCost', value)}
							unitPrefix="Rp"
							min={0}
							step={100}
							required
							helper={`Nilai awal: ${formatRupiah(context.initialParameters.unitMaterialCost)} (${context.risk.title})`}
							error={errors.unitMaterialCost}
							onReset={
								draft.unitMaterialCost !== String(context.initialParameters.unitMaterialCost)
									? () => handleFieldReset('unitMaterialCost')
									: undefined
							}
							resetLabel="Kembalikan"
						/>

						{calcState === 'error' && (
							<div className="sp-inline-alert" role="alert">
								<p>{calcError}</p>
								<Button
									variant="secondary"
									onClick={handleRetryCalculation}
									disabled={hasErrors}
								>
									Hitung ulang
								</Button>
							</div>
						)}

						<div className="sp-form-actions">
							<Button
								type="submit"
								variant="primary"
								disabled={hasErrors || calcState === 'calculating'}
							>
								<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
									<path d="M21 12a9 9 0 1 1-2.64-6.36" />
									<path d="M21 3v6h-6" />
								</svg>
								<span>Hitung ulang</span>
							</Button>
							<Button
								type="button"
								variant="secondary"
								onClick={handleRestoreAll}
								disabled={!isDirty && !hasErrors}
							>
								<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
									<path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
									<path d="M3 3v5h5" />
								</svg>
								<span>Pulihkan ke awal</span>
							</Button>
						</div>
					</form>
				</div>

				<aside className="sp-panel sp-ledger-panel" aria-label="Rincian angka yang dipakai">
					<div className="sp-panel-head">
						<h2 className="sp-panel-title sp-icon-line">
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#075985" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
								<path d="M4 3h16v18l-2.5-1.75L15 21l-3-1.75L9 21l-2.5-1.75L4 21Z" />
								<path d="M8 8h8" />
								<path d="M8 12h8" />
								<path d="M8 16h5" />
							</svg>
							<span>Angka yang dipakai</span>
						</h2>
						<p className="sp-panel-desc">{context.risk.summary}</p>
					</div>

					<dl className="sp-ledger">
						<div className="sp-ledger-row">
							<dt>Saldo awal</dt>
							<dd className="tabular-num">{formatRupiah(context.baseline.openingCash)}</dd>
						</div>
						<div className="sp-ledger-row">
							<dt>Perkiraan pendapatan</dt>
							<dd className="tabular-num">
								{result
									? formatRupiah(result.revenue)
									: canUseRiskFallback
										? formatRupiah(context.risk.unitPrice * context.risk.volume)
										: 'Menunggu perhitungan'}
							</dd>
						</div>
						<div className="sp-ledger-row">
							<dt>Total biaya bahan</dt>
							<dd className="tabular-num">
								{result
									? formatRupiah(result.materialTotal)
									: canUseRiskFallback
										? formatRupiah(context.risk.unitMaterialCost * context.risk.volume)
										: 'Menunggu perhitungan'}
							</dd>
						</div>
						<div className="sp-ledger-row">
							<dt>Biaya tetap</dt>
							<dd className="tabular-num">{formatRupiah(context.baseline.fixedCost)}</dd>
						</div>
						<div className="sp-ledger-row">
							<dt>Batas aman kas</dt>
							<dd className="tabular-num">{formatRupiah(context.baseline.reserveLimit)}</dd>
						</div>
						<div className="sp-ledger-row sp-ledger-total">
							<dt>Selisih dari tanpa tindakan</dt>
							<dd
								className={`tabular-num ${
									result
										? result.deltaFromRisk < 0
											? 'is-negative'
											: result.deltaFromRisk > 0
												? 'is-positive'
												: ''
										: ''
								}`}
							>
								{result
									? formatSignedRupiah(result.deltaFromRisk)
									: canUseRiskFallback
										? formatSignedRupiah(0)
										: 'Menunggu perhitungan'}
							</dd>
						</div>
					</dl>
				</aside>
			</div>
		</section>
	);
}
