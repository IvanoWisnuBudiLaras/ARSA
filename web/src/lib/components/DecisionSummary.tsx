import type { DecisionSummaryData } from '@/lib/contracts/decision';
import {
	computeDecisionStatus,
	formatRupiah,
	formatRupiahDelta
} from '@/lib/utils/format';
import { Button } from './Button';
import { StatusBadge } from './StatusBadge';

interface DecisionSummaryProps {
	data: DecisionSummaryData;
	onPrimary?: () => void;
	onRetry?: () => void;
}

export function DecisionSummary(props: DecisionSummaryProps) {
	const { data } = props;
	const computed = computeDecisionStatus(
		data.projectedCash,
		data.reserveLimit,
		data.baselineCash
	);
	const displayHeadline = data.headline ?? computed.headline;

	return (
		<>
			<span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
				{data.state === 'ready' ? [data.periodLabel, displayHeadline].filter(Boolean).join('. ') : ''}
			</span>
			<SummaryCard {...props} computed={computed} />
		</>
	);
}

function SummaryCard({
	data, onPrimary, onRetry, computed
}: DecisionSummaryProps & { computed: ReturnType<typeof computeDecisionStatus> }) {
	if (data.state === 'loading') {
		return (
			<section
				className="summary-card accent-belum-lengkap"
				aria-labelledby="summary-heading"
				aria-busy="true"
			>
				<div className="summary-top">
					<StatusBadge status="belum-lengkap" label="Sedang memperbarui" />
					{data.periodLabel && <p className="period-pill">{data.periodLabel}</p>}
				</div>

				<div className="summary-title-group">
					<h1 id="summary-heading" className="summary-title">
						Memperbarui perkiraan sisa uang…
					</h1>
					<p className="summary-note" role="status" aria-live="polite">
						Angka sebelumnya belum diperbarui. Persetujuan rencana ditunda sampai hitungan selesai.
					</p>
				</div>

				{data.projectedCash !== undefined && data.reserveLimit !== undefined && (
					<dl className="metrics-grid is-stale">
						<div className="metric">
							<dt>Perkiraan kas akhir</dt>
							<dd className="metric-value tabular-num">{formatRupiah(data.projectedCash)}</dd>
						</div>
						<div className="metric">
							<dt>Batas aman kas</dt>
							<dd className="metric-sub tabular-num">{formatRupiah(data.reserveLimit)}</dd>
						</div>
					</dl>
				)}

				<div className="summary-actions">
					<Button variant="primary" disabled fullWidth>
						Menghitung ulang…
					</Button>
				</div>
			</section>
		);
	}

	if (data.state === 'empty') {
		return (
			<section
				className="summary-card accent-belum-lengkap"
				aria-labelledby="summary-heading"
				aria-busy="false"
			>
				<div className="summary-top">
					<StatusBadge status="belum-lengkap" label="Belum cukup data" />
				</div>

				<div className="summary-title-group">
					<h1 id="summary-heading" className="summary-title">
						Mulai dari data usaha minggu ini
					</h1>
					<p className="summary-note" role="status" aria-live="polite">
						{data.missingFieldLabel ??
							'Lengkapi saldo awal, batas aman kas, dan biaya tetap untuk melihat sisa uang belanja.'}
					</p>
				</div>

				<ol className="guide-steps" aria-label="Langkah memeriksa sisa uang">
					<li className="guide-step">
						<span className="step-num" aria-hidden="true">
							1
						</span>
						<span className="step-copy">
							<strong>Isi kas dan biaya</strong>
							<span>Catat saldo awal, batas aman, dan biaya tetap minggu ini.</span>
						</span>
					</li>
					<li className="guide-step">
						<span className="step-num" aria-hidden="true">
							2
						</span>
						<span className="step-copy">
							<strong>Periksa risiko harga</strong>
							<span>Tandai perubahan harga bahan yang benar-benar Anda pakai.</span>
						</span>
					</li>
					<li className="guide-step">
						<span className="step-num" aria-hidden="true">
							3
						</span>
						<span className="step-copy">
							<strong>Bandingkan pilihan</strong>
							<span>Lihat sisa uang tiap opsi sebelum menyetujui rencana.</span>
						</span>
					</li>
				</ol>

				<div className="summary-actions">
					<Button variant="primary" href={data.missingFieldHref} onClick={onPrimary}>
						Lengkapi data usaha
					</Button>
				</div>
			</section>
		);
	}

	if (data.state === 'error') {
		return (
			<section
				className="summary-card accent-kritis"
				aria-labelledby="summary-heading"
				aria-busy="false"
			>
				<div className="summary-top">
					<StatusBadge status="kritis" label="Perlu perhatian" />
				</div>

				<div className="summary-title-group">
					<h1 id="summary-heading" className="summary-title">
						Ringkasan belum bisa dimuat
					</h1>
					<p className="summary-note" role="alert">
						{data.errorMessage ??
							'Draf Anda tetap tersimpan aman. Silakan coba muat ulang atau lanjutkan perhitungan manual.'}
					</p>
				</div>

				<div className="summary-actions">
					<Button variant="primary" onClick={onRetry}>
						Coba lagi
					</Button>
					<Button variant="secondary" href="#mulai-usaha">
						Hitung manual
					</Button>
				</div>
			</section>
		);
	}

	const deltaClass = [
		'metric-sub',
		'tabular-num',
		computed.reserveDelta !== null && computed.reserveDelta < 0 ? 'text-critical' : '',
		computed.reserveDelta !== null && computed.reserveDelta > 0 ? 'text-stable' : ''
	]
		.filter(Boolean)
		.join(' ');

	const hasMeter =
		computed.status !== 'belum-lengkap' &&
		data.projectedCash !== undefined &&
		data.reserveLimit !== undefined &&
		data.reserveLimit > 0;
	const scaleMax = hasMeter
		? Math.max(data.projectedCash ?? 0, data.reserveLimit ?? 0, data.baselineCash ?? 0) * 1.15
		: 1;
	const fillPercent = hasMeter
		? Math.max(0, Math.min(100, ((data.projectedCash ?? 0) / scaleMax) * 100))
		: 0;
	const reservePercent = hasMeter
		? Math.max(0, Math.min(100, ((data.reserveLimit ?? 0) / scaleMax) * 100))
		: 0;

	return (
		<section
			className={`summary-card accent-${computed.status}`}
			aria-labelledby="summary-heading"
			aria-busy="false"
		>
			<div className="summary-top">
				<StatusBadge status={computed.status} label={computed.statusLabel} />
				{data.periodLabel && <p className="period-pill">{data.periodLabel}</p>}
			</div>

			<div className="summary-title-group">
				{data.businessName && <p className="business-name">{data.businessName}</p>}
				<h1 id="summary-heading" className="summary-title">
					{data.headline ?? computed.headline}
				</h1>
			</div>

			<dl className="metrics-grid">
				{data.projectedCash !== undefined && (
					<div className="metric">
						<dt>Perkiraan kas akhir</dt>
						<dd className="metric-value tabular-num">{formatRupiah(data.projectedCash)}</dd>
					</div>
				)}
				{data.reserveLimit !== undefined && (
					<>
						<div className="metric">
							<dt>Batas aman kas</dt>
							<dd className="metric-sub tabular-num">{formatRupiah(data.reserveLimit)}</dd>
						</div>
						{computed.reserveDelta !== null && (
							<div className="metric">
								<dt>Selisih dari batas aman</dt>
								<dd className={deltaClass}>{formatRupiahDelta(computed.reserveDelta)}</dd>
							</div>
						)}
					</>
				)}
			</dl>

			{hasMeter && (
				<div className="reserve-meter">
					<div className="meter-labels">
						<span>
							Kas akhir: <strong>{formatRupiah(data.projectedCash ?? 0)}</strong>
						</span>
						<span>
							Garis batas aman: <strong>{formatRupiah(data.reserveLimit ?? 0)}</strong>
						</span>
					</div>
					<div
						className="meter-track"
						role="img"
						aria-label={`Perbandingan kas akhir ${formatRupiah(data.projectedCash ?? 0)} terhadap batas aman ${formatRupiah(data.reserveLimit ?? 0)}`}
					>
						<div
							className={`meter-fill fill-${computed.status}`}
							style={{ width: `${fillPercent}%` }}
						/>
						<span
							className="meter-marker"
							style={{ left: `${reservePercent}%` }}
							aria-hidden="true"
						/>
					</div>
				</div>
			)}

			{(data.cause || data.confidenceLabel) && (
				<dl className="meta-list">
					{data.cause && (
						<div className="meta-row">
							<dt>Penyebab</dt>
							<dd>{data.cause}</dd>
						</div>
					)}
					{data.confidenceLabel && (
						<div className="meta-row">
							<dt>Keyakinan bukti</dt>
							<dd>{data.confidenceLabel}</dd>
						</div>
					)}
				</dl>
			)}

			<div className="summary-actions">
				<Button
					variant="primary"
					href={data.primaryActionHref ?? '/risiko'}
					onClick={onPrimary}
				>
					{data.primaryActionLabel ?? 'Bandingkan pilihan'}
				</Button>
			</div>
		</section>
	);
}
