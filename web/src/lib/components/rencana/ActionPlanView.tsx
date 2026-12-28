'use client';

import { useEffect, useId, useState } from 'react';
import { createHttpActionPlanAdapter } from '$lib/adapters/action-plan';
import { Button } from '$lib/components/Button';
import type {
	ActionPlanAdapter,
	ActionPlanDraft,
	PlanReviewStatus
} from '$lib/contracts/action-plan';
import { evaluateActionPlan } from '$lib/utils/action-plan';
import { formatRupiah, formatRupiahDelta } from '$lib/utils/format';
import './action-plan.css';

interface ActionPlanViewProps {
	businessId?: string;
	planId?: string;
	adapter?: ActionPlanAdapter;
}

const defaultAdapter = createHttpActionPlanAdapter();

const STATUS_TEXT: Record<PlanReviewStatus, string> = {
	'siap-ditinjau': 'Siap ditinjau',
	'perlu-tinjau-ulang': 'Perlu tinjau ulang',
	'belum-lengkap': 'Belum lengkap'
};

export function ActionPlanView({
	businessId = 'usaha-aktif',
	planId,
	adapter = defaultAdapter
}: ActionPlanViewProps) {
	const [loading, setLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [plan, setPlan] = useState<ActionPlanDraft | null>(null);
	const [priceText, setPriceText] = useState('');
	const [volumeText, setVolumeText] = useState('');

	const priceId = useId();
	const volumeId = useId();

	useEffect(() => {
		let cancelled = false;
		async function load() {
			setLoading(true);
			const result = await adapter.loadCurrentPlan(businessId, planId);
			if (cancelled) return;
			if (!result.ok) {
				setErrorMessage(result.errorMessage ?? 'Draf rencana belum dapat dimuat.');
				setPlan(null);
			} else if (result.empty || !result.plan) {
				setErrorMessage(null);
				setPlan(null);
			} else {
				setErrorMessage(null);
				setPlan(result.plan);
				setPriceText(String(result.plan.proposedPrice));
				setVolumeText(String(result.plan.proposedVolume));
			}
			setLoading(false);
		}
		void load();
		return () => {
			cancelled = true;
		};
	}, [adapter, businessId, planId]);

	if (loading) {
		return (
			<section className="plan-card" aria-busy="true">
				<h1 className="plan-title">Memuat draf rencana tindakan...</h1>
				<p className="plan-text">Sedang memeriksa rincian biaya, manfaat, dan asumsi usaha.</p>
			</section>
		);
	}

	if (errorMessage) {
		return (
			<section className="plan-card" role="alert">
				<h1 className="plan-title">Draf rencana belum tersedia</h1>
				<p className="plan-text">{errorMessage}</p>
				<div className="plan-actions">
					<Button variant="primary" href="/rencana">
						Kembali ke percakapan
					</Button>
					<Button variant="secondary" href="/">
						Hitung manual di Usaha
					</Button>
				</div>
			</section>
		);
	}

	if (!plan) {
		return (
			<section className="plan-card">
				<h1 className="plan-title">Belum ada draf rencana tindakan</h1>
				<p className="plan-text">
					Mulai dari percakapan pemulihan atau hitung sisa kas di halaman Usaha untuk menyiapkan draf
					rencana tindakan.
				</p>
				<div className="plan-actions">
					<Button variant="primary" href="/rencana">
						Tanya asisten pemulihan
					</Button>
					<Button variant="secondary" href="/">
						Buka halaman Usaha
					</Button>
				</div>
			</section>
		);
	}

	const parsedPrice = /^\d+$/.test(priceText.trim()) ? Number(priceText.trim()) : NaN;
	const parsedVolume = /^\d+$/.test(volumeText.trim()) ? Number(volumeText.trim()) : NaN;
	const projection = evaluateActionPlan(plan, parsedPrice, parsedVolume);

	const ready = projection.costKnown && projection.endingCash !== null &&
		projection.effectiveStatus === 'siap-ditinjau' && !projection.assumptionsChanged;
	const approvalUrl = '/rencana/persetujuan?' + new URLSearchParams({
		planId: plan.planId, revision: String(plan.revision)
	});

	function handleResetAssumptions() {
		if (!plan) return;
		setPriceText(String(plan.proposedPrice));
		setVolumeText(String(plan.proposedVolume));
	}

	return (
		<section className="plan-workspace" aria-label="Rincian draf rencana tindakan">
			<div className="plan-card">
				<header className="plan-header">
					<div>
						<h1 className="plan-title">Rencana Tindakan Pemulihan</h1>
						<p className="plan-meta">
							{plan.businessName} · {plan.periodLabel} · Revisi {plan.revision} · Tenggat:{' '}
							{plan.deadlineLabel}
						</p>
					</div>
					<span className={`plan-badge plan-badge-${projection.effectiveStatus}`}>
						{STATUS_TEXT[projection.effectiveStatus]}
					</span>
				</header>

				<div className="sr-only" role="status" aria-live="polite">
					{projection.statusNote}
				</div>

				{!projection.costKnown && (
					<div className="plan-alert plan-alert-critical" role="alert">
						Biaya tindakan belum diketahui dan tidak dianggap gratis. Lengkapi perkiraan biaya
						sebelum menyetujui rencana.
					</div>
				)}

				{projection.assumptionsChanged && (
					<div className="plan-alert" role="status">
						{projection.statusNote}
					</div>
				)}

				<div className="plan-section">
					<h2 className="plan-section-title">Ringkasan masalah</h2>
					<p className="plan-text">{plan.problemSummary}</p>
				</div>

				<div className="plan-section">
					<h2 className="plan-section-title">Tujuan pemulihan</h2>
					<p className="plan-text">{plan.recoveryGoal}</p>
				</div>

				<div className="plan-kpi-grid">
					<div className="plan-kpi-box">
						<span className="plan-kpi-label">Kas awal kondisi sekarang</span>
						<span className="plan-kpi-value">
							{formatRupiah(plan.initialCondition.baselineEndingCash)}
						</span>
					</div>
					<div className="plan-kpi-box">
						<span className="plan-kpi-label">Perkiraan kas setelah tindakan</span>
						<span className="plan-kpi-value">
							{projection.endingCash !== null ? formatRupiah(projection.endingCash) : 'Belum dapat dihitung'}
						</span>
					</div>
					<div className="plan-kpi-box">
						<span className="plan-kpi-label">Manfaat dibanding kondisi sekarang</span>
						<span className="plan-kpi-value">
							{projection.benefitVsBaseline !== null
								? formatRupiahDelta(projection.benefitVsBaseline)
								: 'Belum diketahui'}
						</span>
					</div>
					<div className="plan-kpi-box">
						<span className="plan-kpi-label">Biaya tindakan</span>
						<span className="plan-kpi-value">
							{plan.actionCost !== null ? formatRupiah(plan.actionCost) : 'Belum diketahui'}
						</span>
					</div>
				</div>

				<div className="plan-section">
					<h2 className="plan-section-title">Hubungan volume penjualan dan kas</h2>
					<div className="plan-table-wrap">
						<table className="plan-table">
							<thead>
								<tr>
									<th scope="col">Kondisi</th>
									<th scope="col" className="num">
										Harga jual
									</th>
									<th scope="col" className="num">
										Porsi terjual
									</th>
									<th scope="col" className="num">
										Kas akhir
									</th>
									<th scope="col" className="num">
										Dari batas aman
									</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td>Kondisi awal (tanpa perubahan)</td>
									<td className="num">{formatRupiah(plan.initialCondition.baselinePrice)}</td>
									<td className="num">{plan.initialCondition.baselineVolume} porsi</td>
									<td className="num">{formatRupiah(plan.initialCondition.baselineEndingCash)}</td>
									<td className="num">
										{formatRupiahDelta(
											plan.initialCondition.baselineEndingCash - plan.initialCondition.reserveLimit
										)}
									</td>
								</tr>
								<tr>
									<td>Pilihan saat ini</td>
									<td className="num">
										{Number.isInteger(parsedPrice) ? formatRupiah(parsedPrice) : 'Belum valid'}
									</td>
									<td className="num">
										{Number.isInteger(parsedVolume) ? `${parsedVolume} porsi` : 'Belum valid'}
									</td>
									<td className="num">
										{projection.endingCash !== null ? formatRupiah(projection.endingCash) : 'Belum diketahui'}
									</td>
									<td className="num">
										{projection.reserveDelta !== null
											? formatRupiahDelta(projection.reserveDelta)
											: 'Belum diketahui'}
									</td>
								</tr>
								<tr>
									<td>{projection.assumptionsChanged ? 'Skenario pembanding' : plan.riskScenario.label}</td>
									<td className="num">
										{Number.isInteger(parsedPrice) ? formatRupiah(parsedPrice) : 'Belum valid'}
									</td>
									<td className="num">{plan.riskScenario.volume} porsi</td>
									<td className="num">
										{projection.riskEndingCash !== null
											? formatRupiah(projection.riskEndingCash)
											: 'Belum diketahui'}
									</td>
									<td className="num">
										{projection.riskReserveDelta !== null
											? formatRupiahDelta(projection.riskReserveDelta)
											: 'Belum diketahui'}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
					<p className="plan-meta">{projection.riskEndingCash === null || projection.riskReserveDelta === null
						? 'Kas pembanding belum dapat dihitung.'
						: <>Pada {plan.riskScenario.volume} porsi, kas akhir {formatRupiah(projection.riskEndingCash)}.
							{' '}Selisih dari batas aman {formatRupiahDelta(projection.riskReserveDelta)}.</>}</p>
				</div>

				<div className="plan-section">
					<h2 className="plan-section-title">Langkah tindakan berurutan</h2>
					<ol className="plan-list">
						{plan.steps.map((step) => (
							<li key={step.order}>
								<strong>{step.title}</strong> — {step.owner} ({step.dueLabel})
							</li>
						))}
					</ol>
				</div>

				{plan.rejectedAlternatives.length > 0 && (
					<div className="plan-section">
						<h2 className="plan-section-title">Alternatif yang gugur</h2>
						<ul className="plan-list">
							{plan.rejectedAlternatives.map((alt) => (
								<li key={alt.id}>
									<strong>{alt.title}</strong> (kas akhir {formatRupiah(alt.projectedCash)}):{' '}
									{alt.reason}
								</li>
							))}
						</ul>
					</div>
				)}
			</div>

			<aside className="plan-card" aria-label="Ubah asumsi dan lanjutkan">
				<h2 className="plan-section-title">Ubah asumsi rencana</h2>
				<p className="plan-meta">
					Mengubah harga atau perkiraan porsi akan membatalkan status tinjauan sebelumnya dan
					meminta tinjauan ulang.
				</p>

				<div className="plan-form-grid">
					<div className="plan-field">
						<label htmlFor={priceId}>Harga jual per porsi (Rp)</label>
						<input
							id={priceId}
							className="plan-input"
							type="text"
							inputMode="numeric"
							value={priceText}
							onChange={(e) => setPriceText(e.target.value)}
						/>
					</div>
					<div className="plan-field">
						<label htmlFor={volumeId}>Perkiraan terjual (porsi)</label>
						<input
							id={volumeId}
							className="plan-input"
							type="text"
							inputMode="numeric"
							value={volumeText}
							onChange={(e) => setVolumeText(e.target.value)}
						/>
					</div>
				</div>

				<div className="plan-section">
					<h3 className="plan-section-title">Asumsi yang dipakai</h3>
					<ul className="plan-list">
						{plan.assumptions.map((item, idx) => (
							<li key={idx}>{item}</li>
						))}
					</ul>
				</div>

				<div className="plan-section">
					<h3 className="plan-section-title">Referensi simulasi</h3>
					<a className="plan-ref-link" href={plan.simulationRef.href}>
						{plan.simulationRef.label}
					</a>
				</div>

				<div className="plan-actions">
					{projection.assumptionsChanged && (
						<Button variant="secondary" onClick={handleResetAssumptions}>
							Pulihkan acuan awal
						</Button>
					)}
					<Button
						variant="primary"
						href={ready ? approvalUrl : undefined}
						disabled={!ready}
					>
						Lanjut ke persetujuan
					</Button>
					<Button variant="ghost" href="/rencana">
						Kembali ke percakapan
					</Button>
				</div>
			</aside>
		</section>
	);
}
