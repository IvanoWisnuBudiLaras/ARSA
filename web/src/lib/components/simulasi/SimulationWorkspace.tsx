'use client';

import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { createHttpSimulationWorkspaceAdapter } from '$lib/adapters/simulation-workspace';
import { Button } from '$lib/components/Button';
import { StatusBadge } from '$lib/components/StatusBadge';
import type {
	SimulationWorkspaceAdapter,
	SimulationWorkspaceData
} from '$lib/contracts/simulation-workspace';
import { formatRupiah, formatRupiahDelta } from '$lib/utils/format';
import './simulation-workspace.css';

interface SimulationWorkspaceProps {
	businessId?: string;
	riskId?: string;
	adapter?: SimulationWorkspaceAdapter;
}

type ViewState =
	| 'loading'
	| 'ready'
	| 'needs-review'
	| 'loading-version'
	| 'empty'
	| 'error';

const defaultAdapter = createHttpSimulationWorkspaceAdapter();

function scalePercent(value: number, max: number): number {
	return Math.max(0, Math.min(100, (value / max) * 100));
}

export function SimulationWorkspace({
	businessId = 'usaha-aktif',
	riskId = 'risiko-aktif',
	adapter = defaultAdapter
}: SimulationWorkspaceProps) {
	const [viewState, setViewState] = useState<ViewState>('loading');
	const [workspace, setWorkspace] = useState<SimulationWorkspaceData | null>(null);
	const [missingFields, setMissingFields] = useState<string[]>([]);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
	const [pendingVersion, setPendingVersion] = useState<number | null>(null);
	const [announcement, setAnnouncement] = useState('');
	const [reloadKey, setReloadKey] = useState(0);

	const requestSeq = useRef(0);
	const versionSelectId = useId();
	const versionSelectRef = useRef<HTMLSelectElement>(null);
	const comparisonTitleRef = useRef<HTMLHeadingElement>(null);
	const focusTargetRef = useRef<'comparison' | 'version' | null>(null);

	useEffect(() => {
		if (viewState !== 'ready' || !focusTargetRef.current) return;
		const target =
			focusTargetRef.current === 'comparison'
				? comparisonTitleRef.current
				: versionSelectRef.current;
		focusTargetRef.current = null;
		target?.focus();
	}, [viewState]);

	useEffect(() => {
		let cancelled = false;
		const seq = ++requestSeq.current;

		setViewState('loading');
		setErrorMessage(null);
		setWorkspace(null);
		setMissingFields([]);
		setPendingVersion(null);
		setSelectedVersion(null);
		setAnnouncement('Memuat ruang kerja simulasi.');

		async function load() {
			const result = await adapter.loadWorkspace({ businessId, riskId });
			if (cancelled || seq !== requestSeq.current) return;

			if (!result.ok || !result.response) {
				const message =
					result.errorMessage ??
					'Ruang kerja simulasi belum dapat dimuat. Data Anda tetap aman; coba lagi atau kembali ke halaman Risiko.';
				setErrorMessage(message);
				setViewState('error');
				setAnnouncement(message);
				return;
			}

			if (result.response.state === 'empty') {
				setWorkspace(null);
				setMissingFields(result.response.missingFields ?? []);
				setViewState('empty');
				setAnnouncement('Data usaha belum lengkap. Lengkapi data usaha untuk mulai simulasi.');
				return;
			}

			const data = result.response.workspace;
			if (!data) {
				const message = 'Data ruang kerja simulasi belum lengkap.';
				setErrorMessage(message);
				setViewState('error');
				setAnnouncement(message);
				return;
			}

			setWorkspace(data);
			setSelectedVersion(data.profileVersion);
			setViewState('ready');
			setAnnouncement(
				`Ruang kerja simulasi siap. Kondisi acuan ${formatRupiah(data.baseline.closingCash)}, tanpa tindakan ${formatRupiah(data.noAction.closingCash)} pada periode ${data.periodLabel}.`
			);
		}

		void load();
		return () => {
			cancelled = true;
		};
	}, [adapter, businessId, riskId, reloadKey]);

	function handleVersionChange(event: ChangeEvent<HTMLSelectElement>) {
		if (!workspace) return;
		const nextVersion = Number(event.target.value);
		if (!Number.isInteger(nextVersion) || nextVersion === selectedVersion) return;

		setErrorMessage(null);

		if (nextVersion === workspace.profileVersion) {
			setSelectedVersion(nextVersion);
			setPendingVersion(null);
			setViewState('ready');
			setAnnouncement(
				`Tetap memakai versi ${nextVersion}. Perbandingan siap ditinjau.`
			);
			return;
		}

		setSelectedVersion(nextVersion);
		setPendingVersion(nextVersion);
		setViewState('needs-review');
		setAnnouncement(
			`Versi ${nextVersion} dipilih. Perbandingan versi ${workspace.profileVersion} ditahan sampai ditinjau ulang.`
		);
	}

	function handleCancelReview() {
		if (!workspace) return;
		focusTargetRef.current = 'version';
		setSelectedVersion(workspace.profileVersion);
		setPendingVersion(null);
		setErrorMessage(null);
		setViewState('ready');
		setAnnouncement(
			`Tinjauan versi baru dibatalkan. Tetap memakai versi ${workspace.profileVersion}.`
		);
	}

	async function handleConfirmVersion() {
		if (pendingVersion === null) return;
		const requestedVersion = pendingVersion;
		const seq = ++requestSeq.current;

		setErrorMessage(null);
		setViewState('loading-version');
		setAnnouncement(`Memeriksa data usaha versi ${requestedVersion}.`);

		const result = await adapter.loadWorkspace({
			businessId,
			riskId,
			version: requestedVersion
		});
		if (seq !== requestSeq.current) return;

		if (
			!result.ok ||
			!result.response ||
			result.response.state !== 'ready' ||
			!result.response.workspace
		) {
			const message =
				result.errorMessage ??
				`Data usaha versi ${requestedVersion} belum dapat dimuat. Perbandingan tetap ditahan.`;
			setErrorMessage(message);
			setViewState('needs-review');
			setAnnouncement(message);
			return;
		}

		const nextWorkspace = result.response.workspace;
		focusTargetRef.current = 'comparison';
		setWorkspace(nextWorkspace);
		setSelectedVersion(nextWorkspace.profileVersion);
		setPendingVersion(null);
		setViewState('ready');
		setAnnouncement(
			`Perbandingan versi ${nextWorkspace.profileVersion} siap. Kondisi acuan ${formatRupiah(nextWorkspace.baseline.closingCash)}, tanpa tindakan ${formatRupiah(nextWorkspace.noAction.closingCash)}.`
		);
	}

	let content: ReactNode;

	if (viewState === 'loading') {
		content = (
			<section className="sim-state-card" aria-busy="true">
				<h1 className="sim-title">Memuat ruang kerja simulasi…</h1>
				<p className="sim-lead">Sedang memeriksa risiko aktif dan kondisi acuan usaha.</p>
			</section>
		);
	} else if (viewState === 'empty') {
		content = (
			<section className="sim-state-card" aria-labelledby="sim-empty-title">
				<StatusBadge status="belum-lengkap" label="Data belum lengkap" />
				<h1 id="sim-empty-title" className="sim-title">
					Lengkapi data usaha untuk mulai simulasi
				</h1>
				<p className="sim-lead">
					ARSA membutuhkan catatan usaha minggu ini sebelum menampilkan kondisi acuan dan
					dampak risiko.
				</p>
				{missingFields.length > 0 && (
					<div className="sim-missing-group">
						<h2 className="sim-subheading">Yang perlu dilengkapi</h2>
						<ul className="sim-missing-list">
							{missingFields.map((field) => (
								<li key={field}>{field}</li>
							))}
						</ul>
					</div>
				)}
				<div className="sim-actions">
					<Button variant="primary" href="/">
						Lengkapi data usaha
					</Button>
					<Button variant="ghost" href="/risiko">
						Kembali ke risiko
					</Button>
				</div>
			</section>
		);
	} else if (viewState === 'error' || !workspace) {
		content = (
			<section className="sim-state-card" role="alert" aria-labelledby="sim-error-title">
				<StatusBadge status="kritis" label="Perlu perhatian" />
				<h1 id="sim-error-title" className="sim-title">
					Ruang kerja simulasi belum dapat dimuat
				</h1>
				<p className="sim-lead">
					{errorMessage ??
						'Data Anda tetap aman. Coba lagi atau kembali ke halaman Risiko.'}
				</p>
				<div className="sim-actions">
					<Button variant="primary" onClick={() => setReloadKey((value) => value + 1)}>
						Coba lagi
					</Button>
					<Button variant="ghost" href="/risiko">
						Kembali ke risiko
					</Button>
				</div>
			</section>
		);
	} else {
		const { risk, baseline, noAction } = workspace;
		const scaleMax =
			Math.max(baseline.closingCash, noAction.closingCash, workspace.reserveLimit, 1) * 1.15;
		const reservePosition = scalePercent(workspace.reserveLimit, scaleMax);

		content = (
			<>
				<header className="sim-header">
					<div className="sim-heading-group">
						<p className="sim-business">{workspace.businessName}</p>
						<h1 className="sim-title">Ruang Kerja Simulasi</h1>
						<p className="sim-subtitle">
							Periksa kondisi acuan dan dampak risiko pada periode yang sama sebelum mencoba
							pilihan.
						</p>
					</div>

					<div className="sim-context">
						<p className="sim-period">Periode {workspace.periodLabel}</p>
						<div className="sim-version-field">
							<label htmlFor={versionSelectId} className="sim-version-label">
								Versi profil
							</label>
							<select
								ref={versionSelectRef}
								id={versionSelectId}
								className="sim-version-select"
								value={selectedVersion ?? workspace.profileVersion}
								onChange={handleVersionChange}
								disabled={viewState === 'loading-version'}
							>
								{workspace.versions.map((item) => (
									<option key={item.version} value={item.version}>
										Versi {item.version}
										{item.isLatest ? ' · terbaru' : ''}
									</option>
								))}
							</select>
						</div>
					</div>
				</header>

				{viewState === 'needs-review' && (
					<section className="sim-panel sim-gate" aria-labelledby="sim-review-title">
						<div className="sim-gate-top">
							<StatusBadge status="waspada" label="Perlu ditinjau ulang" />
						</div>
						<h2 id="sim-review-title" className="sim-section-title">
							Perbandingan versi {workspace.profileVersion} ditahan
						</h2>
						<p className="sim-lead">
							Anda memilih versi {pendingVersion ?? selectedVersion}. Data usaha berbeda dari
							versi yang sedang ditampilkan, jadi perbandingan sebelumnya tidak dipakai sampai
							Anda meninjau ulang angka versi {pendingVersion ?? selectedVersion}.
						</p>
						{errorMessage && (
							<p className="sim-inline-error" role="alert">
								{errorMessage}
							</p>
						)}
						<div className="sim-actions">
							<Button variant="primary" onClick={() => void handleConfirmVersion()}>
								Tinjau ulang versi {pendingVersion ?? selectedVersion}
							</Button>
							<Button variant="ghost" onClick={handleCancelReview}>
								Kembali ke versi {workspace.profileVersion}
							</Button>
						</div>
					</section>
				)}

				{viewState === 'loading-version' && (
					<section className="sim-panel sim-gate" aria-busy="true" aria-labelledby="sim-version-loading">
						<h2 id="sim-version-loading" className="sim-section-title">
							Memeriksa data usaha versi {pendingVersion ?? selectedVersion}…
						</h2>
						<p className="sim-lead">
							Perbandingan ditahan sampai data versi terbaru selesai diperiksa.
						</p>
					</section>
				)}

				{viewState === 'ready' && (
					<>
						<section
							className={`sim-risk-panel sim-risk-${risk.urgency}`}
							aria-labelledby="sim-risk-title"
						>
							<div className="sim-risk-top">
								<p className="sim-kicker">Risiko aktif</p>
								<StatusBadge status={risk.urgency} label={risk.urgencyLabel} />
							</div>
							<h2 id="sim-risk-title" className="sim-section-title">
								{risk.title}
							</h2>
							<p className="sim-risk-desc">
								{risk.ingredientName} naik dari {formatRupiah(risk.previousUnitCost)} menjadi{' '}
								{formatRupiah(risk.newUnitCost)} per {risk.unitLabel}.
							</p>
							<dl className="sim-risk-meta">
								<div>
									<dt>Sumber</dt>
									<dd>{risk.sourceLabel}</dd>
								</div>
								<div>
									<dt>Keyakinan bukti</dt>
									<dd>{risk.confidenceLabel}</dd>
								</div>
								<div>
									<dt>Dampak ke kas</dt>
									<dd className="tabular-num sim-impact">{formatRupiahDelta(noAction.impact)}</dd>
								</div>
							</dl>
						</section>

						<section className="sim-panel" aria-labelledby="sim-comparison-title">
							<div className="sim-section-head">
								<div>
									<p className="sim-kicker">Periode {workspace.periodLabel}</p>
									<h2
										id="sim-comparison-title"
										ref={comparisonTitleRef}
										tabIndex={-1}
										className="sim-section-title"
									>
										Kondisi acuan dan tanpa tindakan
									</h2>
								</div>
								<p className="sim-version-chip">Profil versi {workspace.profileVersion}</p>
							</div>

							<p className="sim-lead">
								Pada periode yang sama, kenaikan harga bahan menurunkan sisa uang dari kondisi
								acuan.
							</p>

							<div className="sim-scale" aria-hidden="true">
								<div className="sim-scale-row">
									<div className="sim-scale-label">
										<span>{baseline.label}</span>
										<strong className="tabular-num">
											{formatRupiah(baseline.closingCash)}
										</strong>
									</div>
									<div className="sim-scale-track">
										<div
											className="sim-scale-bar sim-scale-bar-baseline"
											style={{
												width: `${scalePercent(baseline.closingCash, scaleMax)}%`
											}}
										/>
										<span
											className="sim-scale-marker"
											style={{ left: `${reservePosition}%` }}
										/>
									</div>
								</div>
								<div className="sim-scale-row">
									<div className="sim-scale-label">
										<span>{noAction.label}</span>
										<strong className="tabular-num">
											{formatRupiah(noAction.closingCash)}
										</strong>
									</div>
									<div className="sim-scale-track">
										<div
											className="sim-scale-bar sim-scale-bar-no-action"
											style={{
												width: `${scalePercent(noAction.closingCash, scaleMax)}%`
											}}
										/>
										<span
											className="sim-scale-marker"
											style={{ left: `${reservePosition}%` }}
										/>
									</div>
								</div>
								<p className="sim-scale-legend">
									Garis vertikal menandai batas aman {formatRupiah(workspace.reserveLimit)}.
								</p>
							</div>

							<div className="sim-table-wrap">
								<table className="sim-table">
									<caption className="sr-only">
										Perbandingan kas akhir kondisi acuan dan tanpa tindakan pada periode{' '}
										{workspace.periodLabel}
									</caption>
									<thead>
										<tr>
											<th scope="col">Kondisi</th>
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
											<th scope="row">{baseline.label}</th>
											<td className="num">
												<span className="sim-cell-label">Kas akhir</span>
												{formatRupiah(baseline.closingCash)}
											</td>
											<td
												className={`num ${
													baseline.reserveGap < 0 ? 'text-critical' : 'text-stable'
												}`}
											>
												<span className="sim-cell-label">Dari batas aman</span>
												{formatRupiahDelta(baseline.reserveGap)}
											</td>
										</tr>
										<tr className="sim-row-risk">
											<th scope="row">{noAction.label}</th>
											<td className="num">
												<span className="sim-cell-label">Kas akhir</span>
												{formatRupiah(noAction.closingCash)}
											</td>
											<td
												className={`num ${
													noAction.reserveGap < 0 ? 'text-critical' : 'text-stable'
												}`}
											>
												<span className="sim-cell-label">Dari batas aman</span>
												{formatRupiahDelta(noAction.reserveGap)}
											</td>
										</tr>
									</tbody>
								</table>
							</div>

							{noAction.reserveGap < 0 && (
								<p className="sim-gap-note">
									Tanpa tindakan, uang belanja kurang{' '}
									<strong>{formatRupiah(Math.abs(noAction.reserveGap))}</strong> dari batas aman{' '}
									{formatRupiah(workspace.reserveLimit)}.
								</p>
							)}

							<section className="sim-assumptions" aria-labelledby="sim-assumption-title">
								<h3 id="sim-assumption-title" className="sim-subheading">
									Angka yang dipakai
								</h3>
								<dl className="sim-assumption-grid">
									<div>
										<dt>Uang awal</dt>
										<dd className="tabular-num">{formatRupiah(baseline.openingCash)}</dd>
									</div>
									<div>
										<dt>Biaya tetap</dt>
										<dd className="tabular-num">{formatRupiah(baseline.fixedCost)}</dd>
									</div>
									<div>
										<dt>Penjualan {baseline.productLabel.toLowerCase()}</dt>
										<dd className="tabular-num">
											{baseline.unitsSold} {risk.unitLabel} × {formatRupiah(baseline.unitPrice)}
										</dd>
									</div>
									<div>
										<dt>Bahan sebelum naik</dt>
										<dd className="tabular-num">
											{formatRupiah(risk.previousUnitCost)} per {risk.unitLabel}
										</dd>
									</div>
									<div>
										<dt>Bahan setelah naik</dt>
										<dd className="tabular-num">
											{formatRupiah(risk.newUnitCost)} per {risk.unitLabel}
										</dd>
									</div>
									<div>
										<dt>Batas aman kas</dt>
										<dd className="tabular-num">{formatRupiah(workspace.reserveLimit)}</dd>
									</div>
								</dl>
							</section>
						</section>

						<div className="sim-footer-actions">
							<Button variant="ghost" href="/risiko">
								Kembali ke risiko
							</Button>
						</div>
					</>
				)}
			</>
		);
	}

	return (
		<>
			<div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
				{announcement}
			</div>
			{content}
		</>
	);
}
