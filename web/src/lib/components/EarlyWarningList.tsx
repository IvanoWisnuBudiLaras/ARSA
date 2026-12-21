'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type {
	DeduplicatedEarlyWarning,
	EarlyWarningItem,
	EarlyWarningViewData,
	RiskDetailSummary
} from '@/lib/contracts/alerts';
import {
	countUnreadActiveAlerts,
	deduplicateAlerts,
	mapAlertBadge,
	sanitizeRiskHref
} from '@/lib/utils/alerts';
import { formatRupiah } from '@/lib/utils/format';
import { Button } from './Button';
import { StatusBadge } from './StatusBadge';

interface EarlyWarningListProps {
	data: EarlyWarningViewData;
	initialRiskId?: string;
	onRetry?: () => void;
	onToggleRead?: (alert: EarlyWarningItem, nextRead: boolean) => void;
	onOpenRisk?: (alert: EarlyWarningItem) => void;
}

export function EarlyWarningList({
	data,
	initialRiskId,
	onRetry,
	onToggleRead,
	onOpenRisk
}: EarlyWarningListProps) {
	const [readOverrides, setReadOverrides] = useState<Record<string, boolean>>({});
	const [activeRiskId, setActiveRiskId] = useState<string | null>(initialRiskId ?? null);
	const [announcement, setAnnouncement] = useState('');
	const detailRef = useRef<HTMLElement | null>(null);
	const lastTriggerIdRef = useRef<string | null>(null);

	const mergedAlerts = useMemo<EarlyWarningItem[]>(() => {
		return data.alerts.map((alert) => {
			if (Object.prototype.hasOwnProperty.call(readOverrides, alert.id)) {
				return { ...alert, read: readOverrides[alert.id] };
			}
			return alert;
		});
	}, [data.alerts, readOverrides]);

	const items = useMemo<DeduplicatedEarlyWarning[]>(() => {
		return deduplicateAlerts(mergedAlerts);
	}, [mergedAlerts]);

	const unreadActiveCount = useMemo(() => countUnreadActiveAlerts(items), [items]);

	const riskById = useMemo(() => {
		const map = new Map<string, RiskDetailSummary>();
		for (const risk of data.risks ?? []) {
			map.set(risk.id, risk);
		}
		return map;
	}, [data.risks]);

	useEffect(() => {
		if (activeRiskId && detailRef.current) {
			detailRef.current.focus();
		}
	}, [activeRiskId]);

	const handleToggleRead = (alert: EarlyWarningItem) => {
		const nextRead = !alert.read;
		setReadOverrides((prev) => ({ ...prev, [alert.id]: nextRead }));
		setAnnouncement(
			nextRead
				? `Peringatan "${alert.title}" ditandai sudah dibaca.`
				: `Peringatan "${alert.title}" ditandai belum dibaca.`
		);
		onToggleRead?.(alert, nextRead);
	};

	const handleOpenRisk = (alert: EarlyWarningItem) => {
		lastTriggerIdRef.current = alert.id;
		setActiveRiskId(alert.riskId);
		if (riskById.has(alert.riskId)) {
			setAnnouncement(`Membuka risiko: ${riskById.get(alert.riskId)?.title ?? alert.title}.`);
		} else {
			setAnnouncement('Risiko yang diminta sudah tidak tersedia atau telah dipindahkan.');
		}
		onOpenRisk?.(alert);
	};

	const handleCloseRisk = () => {
		const returnId = lastTriggerIdRef.current;
		setActiveRiskId(null);
		setAnnouncement('Kembali ke daftar peringatan dini.');
		if (returnId) {
			requestAnimationFrame(() => {
				const trigger = document.getElementById(`warning-action-${returnId}`);
				trigger?.focus();
			});
		}
	};

	if (data.state === 'loading') {
		return (
			<section
				className="panel"
				aria-labelledby="peringatan-dini-heading"
				aria-busy="true"
			>
				<div className="panel-head">
					<div className="warning-head-row">
						<h2 id="peringatan-dini-heading">Peringatan dini</h2>
						<StatusBadge status="belum-lengkap" label="Memuat peringatan" />
					</div>
					<p className="panel-desc" role="status" aria-live="polite">
						Sedang memeriksa peringatan terbaru untuk usaha Anda.
					</p>
				</div>
			</section>
		);
	}

	if (data.state === 'error') {
		return (
			<section
				className="panel warning-error-panel"
				aria-labelledby="peringatan-dini-heading"
				aria-busy="false"
			>
				<div className="panel-head">
					<div className="warning-head-row">
						<h2 id="peringatan-dini-heading">Peringatan dini</h2>
						<StatusBadge status="kritis" label="Gagal memuat" />
					</div>
					<p className="panel-desc" role="alert">
						{data.errorMessage ??
							'Daftar peringatan belum bisa dimuat saat ini. Kondisi belum dianggap aman sampai pemeriksaan berhasil.'}
					</p>
				</div>
				<div className="warning-actions">
					{onRetry && (
						<Button variant="primary" onClick={onRetry}>
							Coba lagi
						</Button>
					)}
					<Button variant="secondary" href="/">
						Kembali ke ringkasan usaha
					</Button>
				</div>
			</section>
		);
	}

	if (data.state === 'empty' || items.length === 0) {
		return (
			<section
				className="panel"
				aria-labelledby="peringatan-dini-heading"
				aria-busy="false"
			>
				<div className="panel-head">
					<div className="warning-head-row">
						<h2 id="peringatan-dini-heading">Peringatan dini</h2>
						<StatusBadge status="belum-lengkap" label="Belum ada peringatan" />
					</div>
					<p className="panel-desc">
						{data.emptyMessage ??
							'Belum ada peringatan dini untuk usaha ini. Lengkapi data usaha agar ARSA dapat memantau perubahan yang mengancam uang belanja.'}
					</p>
				</div>
				<div className="warning-actions">
					<Button variant="secondary" href={data.emptyActionHref ?? '/'}>
						{data.emptyActionLabel ?? 'Lengkapi data usaha'}
					</Button>
				</div>
			</section>
		);
	}

	const selectedRisk = activeRiskId ? riskById.get(activeRiskId) ?? null : null;

	return (
		<section
			className="panel"
			aria-labelledby="peringatan-dini-heading"
			aria-busy="false"
		>
			<p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
				{announcement}
			</p>

			<div className="panel-head">
				<div className="warning-head-row">
					<h2 id="peringatan-dini-heading">Peringatan dini</h2>
					<StatusBadge
						status={unreadActiveCount > 0 ? 'kritis' : 'stabil'}
						label={
							unreadActiveCount > 0
								? `${unreadActiveCount} belum dibaca`
								: 'Semua sudah dibaca'
						}
					/>
				</div>
				<p className="panel-desc">
					Pantau pemberitahuan yang memengaruhi batas aman kas. Pemberitahuan yang sama digabung agar tidak membingungkan.
				</p>
			</div>

			{activeRiskId !== null && (
				<article
					ref={detailRef}
					tabIndex={-1}
					className={
						selectedRisk
							? `warning-detail warning-detail-${selectedRisk.status}`
							: 'warning-detail warning-detail-belum-lengkap'
					}
					aria-labelledby="risiko-terpilih-heading"
				>
					{selectedRisk ? (
						<>
							<div className="warning-item-top">
								<StatusBadge status={selectedRisk.status} label="Risiko aktif" />
								<span className="period-pill">{selectedRisk.periodLabel}</span>
							</div>
							<h3 id="risiko-terpilih-heading" className="warning-detail-title">
								{selectedRisk.title}
							</h3>
							<dl className="warning-detail-metrics">
								<div>
									<dt>Perkiraan kas akhir</dt>
									<dd className="tabular-num">{formatRupiah(selectedRisk.projectedCash)}</dd>
								</div>
								<div>
									<dt>Batas aman kas</dt>
									<dd className="tabular-num">{formatRupiah(selectedRisk.reserveLimit)}</dd>
								</div>
								{selectedRisk.shortfallAmount !== null && (
									<div>
										<dt>Kekurangan dari batas aman</dt>
										<dd className="tabular-num text-critical">
											{formatRupiah(Math.abs(selectedRisk.shortfallAmount))}
										</dd>
									</div>
								)}
							</dl>
							<p className="warning-summary">{selectedRisk.cause}</p>
							{selectedRisk.nextStepLabel && (
								<p className="warning-note">{selectedRisk.nextStepLabel}</p>
							)}
							{selectedRisk.sourceLabel && (
								<p className="warning-meta">Sumber: {selectedRisk.sourceLabel}</p>
							)}
						</>
					) : (
						<>
							<div className="warning-item-top">
								<StatusBadge status="belum-lengkap" label="Risiko tidak tersedia" />
							</div>
							<h3 id="risiko-terpilih-heading" className="warning-detail-title">
								Catatan risiko tidak ditemukan
							</h3>
							<p className="warning-summary">
								Risiko yang dituju sudah dipindahkan, selesai, atau tidak lagi tersedia. Anda dapat kembali memeriksa daftar peringatan lain.
							</p>
						</>
					)}
					<div className="warning-actions">
						<Button variant="secondary" onClick={handleCloseRisk}>
							Kembali ke peringatan
						</Button>
					</div>
				</article>
			)}

			<ul className="warning-list" aria-label="Daftar peringatan dini">
				{items.map(({ key, alert, occurrences }) => {
					const badge = mapAlertBadge(alert);
					const safeHref = alert.riskAvailable ? sanitizeRiskHref(alert.riskHref) : null;
					const hasShortfall =
						alert.status === 'aktif' &&
						alert.shortfallAmount !== undefined &&
						alert.shortfallAmount !== null &&
						Number.isFinite(alert.shortfallAmount) &&
						alert.shortfallAmount < 0;
					const isUnavailable = alert.status === 'tidak-tersedia' || !alert.riskAvailable;
					const hasInteractiveRisk =
						!isUnavailable && (Boolean(riskById.has(alert.riskId)) || Boolean(onOpenRisk));

					return (
						<li
							key={key}
							className={[
								'warning-item',
								`warning-item-${badge.status}`,
								alert.read ? 'is-read' : 'is-unread'
							].join(' ')}
							data-alert-id={alert.id}
							data-alert-status={alert.status}
							data-occurrences={occurrences}
						>
							<div className="warning-item-top">
								<StatusBadge status={badge.status} label={badge.label} />
								<div className="warning-pills">
									<span className="period-pill">{alert.periodLabel}</span>
									<span className={alert.read ? 'read-state is-read' : 'read-state is-unread'}>
										{alert.read ? 'Sudah dibaca' : 'Belum dibaca'}
									</span>
								</div>
							</div>

							<div className="warning-body">
								<h3 className="warning-title">{alert.title}</h3>
								{hasShortfall && (
									<p className="warning-shortfall">
										Kekurangan{' '}
										<strong className="tabular-num">
											{formatRupiah(Math.abs(alert.shortfallAmount as number))}
										</strong>{' '}
										dari batas aman
									</p>
								)}
								<p className="warning-summary">{alert.summary}</p>
								<div className="warning-meta-row">
									{alert.detectedAtLabel && (
										<span className="warning-meta">Diperbarui: {alert.detectedAtLabel}</span>
									)}
									{occurrences > 1 && (
										<span className="warning-meta">
											Digabung dari {occurrences} pemberitahuan serupa
										</span>
									)}
								</div>
								{isUnavailable && alert.status !== 'selesai' && (
									<p className="warning-note">
										Tautan risiko ini sudah tidak tersedia atau telah dipindahkan.
									</p>
								)}
							</div>

							<div className="warning-actions">
								{hasInteractiveRisk ? (
									<button
										id={`warning-action-${alert.id}`}
										type="button"
										className="arsa-btn arsa-btn-primary"
										onClick={() => handleOpenRisk(alert)}
									>
										Buka risiko
									</button>
								) : safeHref ? (
									<Button variant="primary" href={safeHref}>
										Buka risiko
									</Button>
								) : (
									<Button
										variant="secondary"
										href="/risiko"
										onClick={activeRiskId ? handleCloseRisk : undefined}
									>
										Kembali ke daftar risiko
									</Button>
								)}

								<button
									type="button"
									className="arsa-btn arsa-btn-ghost"
									aria-pressed={alert.read}
									onClick={() => handleToggleRead(alert)}
								>
									{alert.read ? 'Tandai belum dibaca' : 'Tandai sudah dibaca'}
								</button>
							</div>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
