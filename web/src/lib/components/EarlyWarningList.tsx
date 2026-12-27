'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type {
	DeduplicatedEarlyWarning,
	EarlyWarningItem,
	EarlyWarningViewData,
	RiskDetailSummary
} from '@/lib/contracts/alerts';
import {
	applyAlertReadOverrides,
	countUnreadActiveAlerts,
	deduplicateAlerts,
	mapAlertBadge,
	sanitizeRiskHref
} from '@/lib/utils/alerts';
import { formatRupiah, formatRupiahDelta } from '@/lib/utils/format';
import { Button } from './Button';
import { StatusBadge } from './StatusBadge';

interface EarlyWarningListProps {
	data: EarlyWarningViewData;
	initialRiskId?: string;
	onRetry?: () => void;
	onToggleRead?: (alert: EarlyWarningItem, nextRead: boolean, memberIds: string[]) => void;
	onOpenRisk?: (alert: EarlyWarningItem) => void;
	onCloseRisk?: () => void;
}

function mapRiskStatusLabel(status: RiskDetailSummary['status']): string {
	switch (status) {
		case 'kritis':
			return 'Risiko aktif';
		case 'waspada':
			return 'Perlu ditinjau';
		case 'stabil':
			return 'Risiko stabil';
		case 'belum-lengkap':
			return 'Data risiko belum lengkap';
	}
}

export function EarlyWarningList({
	data,
	initialRiskId,
	onRetry,
	onToggleRead,
	onOpenRisk,
	onCloseRisk
}: EarlyWarningListProps) {
	const [readOverrides, setReadOverrides] = useState<Record<string, boolean>>({});
	const [activeRiskId, setActiveRiskId] = useState<string | null>(initialRiskId ?? null);
	const [announcement, setAnnouncement] = useState('');
	const headingRef = useRef<HTMLHeadingElement | null>(null);
	const detailRef = useRef<HTMLElement | null>(null);
	const lastTriggerIdRef = useRef<string | null>(null);
	const shouldRestoreFocusRef = useRef(false);

	const mergedAlerts = useMemo<EarlyWarningItem[]>(() => {
		return applyAlertReadOverrides(data.alerts, readOverrides);
	}, [data.alerts, readOverrides]);

	const items = useMemo<DeduplicatedEarlyWarning[]>(() => {
		return deduplicateAlerts(mergedAlerts);
	}, [mergedAlerts]);

	const unreadActiveCount = useMemo(() => countUnreadActiveAlerts(items), [items]);
	const unreadOtherCount = useMemo(
		() => items.filter((item) => item.alert.status !== 'aktif' && !item.alert.read).length,
		[items]
	);

	const riskById = useMemo(() => {
		const map = new Map<string, RiskDetailSummary>();
		for (const risk of data.risks ?? []) {
			map.set(risk.id, risk);
		}
		return map;
	}, [data.risks]);

	useEffect(() => {
		setActiveRiskId(initialRiskId ?? null);
	}, [initialRiskId]);

	useEffect(() => {
		if (activeRiskId && detailRef.current) {
			detailRef.current.focus();
			return;
		}
		if (!activeRiskId && shouldRestoreFocusRef.current) {
			shouldRestoreFocusRef.current = false;
			const returnId = lastTriggerIdRef.current;
			lastTriggerIdRef.current = null;
			const trigger = returnId ? document.getElementById(`warning-action-${returnId}`) : null;
			(trigger ?? headingRef.current)?.focus();
		}
	}, [activeRiskId]);

	const handleToggleRead = (item: DeduplicatedEarlyWarning) => {
		const nextRead = !item.alert.read;
		setReadOverrides((prev) => ({ ...prev, [item.key]: nextRead }));
		setAnnouncement(
			nextRead
				? `Peringatan "${item.alert.title}" ditandai sudah dibaca.`
				: `Peringatan "${item.alert.title}" ditandai belum dibaca.`
		);
		onToggleRead?.(item.alert, nextRead, item.memberIds);
	};

	const handleOpenRisk = (alert: EarlyWarningItem) => {
		lastTriggerIdRef.current = alert.id;
		shouldRestoreFocusRef.current = false;
		setActiveRiskId(alert.riskId);
		if (riskById.has(alert.riskId)) {
			setAnnouncement(`Membuka risiko: ${riskById.get(alert.riskId)?.title ?? alert.title}.`);
		} else {
			setAnnouncement('Risiko yang diminta sudah tidak tersedia atau telah dipindahkan.');
		}
		onOpenRisk?.(alert);
	};

	const handleCloseRisk = () => {
		shouldRestoreFocusRef.current = true;
		setActiveRiskId(null);
		setAnnouncement('Kembali ke daftar peringatan dini.');
		onCloseRisk?.();
	};

	const renderRiskDetail = (selectedRisk: RiskDetailSummary | null) => (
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
						<StatusBadge
							status={selectedRisk.status}
							label={mapRiskStatusLabel(selectedRisk.status)}
						/>
						<span className="period-pill">{selectedRisk.periodLabel}</span>
					</div>
					<h3 id="risiko-terpilih-heading" className="warning-detail-title">
						{selectedRisk.title}
					</h3>
					<dl className="warning-detail-metrics">
						<div>
							<dt>Perkiraan kas akhir</dt>
							<dd className="tabular-num">
								{Number.isFinite(selectedRisk.projectedCash)
									? formatRupiah(selectedRisk.projectedCash)
									: 'Belum tersedia'}
							</dd>
						</div>
						<div>
							<dt>Batas aman kas</dt>
							<dd className="tabular-num">
								{Number.isFinite(selectedRisk.reserveLimit)
									? formatRupiah(selectedRisk.reserveLimit)
									: 'Belum tersedia'}
							</dd>
						</div>
						{selectedRisk.shortfallAmount !== null &&
							Number.isFinite(selectedRisk.shortfallAmount) && (
								<div>
									<dt>
										{selectedRisk.shortfallAmount < 0
											? 'Kekurangan dari batas aman'
											: 'Selisih dari batas aman'}
									</dt>
									<dd
										className={
											selectedRisk.shortfallAmount < 0
												? 'tabular-num text-critical'
												: selectedRisk.shortfallAmount > 0
													? 'tabular-num text-stable'
													: 'tabular-num'
										}
									>
										{selectedRisk.shortfallAmount < 0
											? formatRupiah(Math.abs(selectedRisk.shortfallAmount))
											: formatRupiahDelta(selectedRisk.shortfallAmount)}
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
	);

	if (data.state === 'loading') {
		return (
			<section
				className="panel"
				aria-labelledby="peringatan-dini-heading"
				aria-busy="true"
			>
				<div className="panel-head">
					<div className="warning-head-row">
						<h2 id="peringatan-dini-heading" ref={headingRef} tabIndex={-1}>
							Peringatan dini
						</h2>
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
						<h2 id="peringatan-dini-heading" ref={headingRef} tabIndex={-1}>
							Peringatan dini
						</h2>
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

	const selectedRisk = activeRiskId ? riskById.get(activeRiskId) ?? null : null;

	if (data.state === 'empty' || items.length === 0) {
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
						<h2 id="peringatan-dini-heading" ref={headingRef} tabIndex={-1}>
							Peringatan dini
						</h2>
						<StatusBadge status="belum-lengkap" label="Belum ada peringatan" />
					</div>
					<p className="panel-desc">
						{data.emptyMessage ??
							'Belum ada peringatan dini untuk usaha ini. Lengkapi data usaha agar ARSA dapat memantau perubahan yang mengancam uang belanja.'}
					</p>
				</div>
				{activeRiskId !== null && renderRiskDetail(selectedRisk)}
				<div className="warning-actions">
					<Button variant="secondary" href={data.emptyActionHref ?? '/'}>
						{data.emptyActionLabel ?? 'Lengkapi data usaha'}
					</Button>
				</div>
			</section>
		);
	}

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
					<h2 id="peringatan-dini-heading" ref={headingRef} tabIndex={-1}>
						Peringatan dini
					</h2>
					<StatusBadge
						status={
							unreadActiveCount > 0
								? 'kritis'
								: unreadOtherCount > 0
									? 'belum-lengkap'
									: 'stabil'
						}
						label={
							unreadActiveCount > 0
								? `${unreadActiveCount} belum dibaca`
								: unreadOtherCount > 0
									? 'Tidak ada peringatan aktif baru'
									: 'Semua sudah dibaca'
						}
					/>
				</div>
				<p className="panel-desc">
					Pantau pemberitahuan yang memengaruhi batas aman kas. Pemberitahuan yang sama digabung agar tidak membingungkan.
				</p>
			</div>

			{activeRiskId !== null && renderRiskDetail(selectedRisk)}

			<ul className="warning-list" aria-label="Daftar peringatan dini">
				{items.map((item) => {
					const { key, alert, occurrences } = item;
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
								) : activeRiskId !== null ? (
									<Button variant="secondary" onClick={handleCloseRisk}>
										Kembali ke daftar risiko
									</Button>
								) : (
									<Button variant="secondary" href="/risiko">
										Kembali ke daftar risiko
									</Button>
								)}

								<button
									type="button"
									className="arsa-btn arsa-btn-ghost"
									aria-pressed={alert.read}
									onClick={() => handleToggleRead(item)}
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
