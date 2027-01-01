'use client';

import { useCallback, useEffect, useState } from 'react';
import { createHttpDecisionHistoryAdapter } from '$lib/adapters/decision-history';
import { Button } from '$lib/components/Button';
import type {
	DecisionHistoryAdapter,
	DecisionHistoryEntry,
	DecisionHistorySnapshot
} from '$lib/contracts/decision-history';
import {
	filterEntriesByPeriod,
	findExactRevision,
	getApprovalLabel,
	getExecutionLabel
} from '$lib/utils/decision-history';
import { formatRupiah } from '$lib/utils/format';
import './decision-history.css';

interface DecisionHistoryPanelProps {
	adapter?: DecisionHistoryAdapter;
}

type LoadState = 'loading' | 'ready' | 'error';

const defaultAdapter = createHttpDecisionHistoryAdapter();

export function DecisionHistoryPanel({
	adapter = defaultAdapter
}: DecisionHistoryPanelProps) {
	const [loadState, setLoadState] = useState<LoadState>('loading');
	const [snapshot, setSnapshot] = useState<DecisionHistorySnapshot | null>(null);
	const [errorMessage, setErrorMessage] = useState('');
	const [selectedPeriod, setSelectedPeriod] = useState('semua');
	const [activeKey, setActiveKey] = useState<{ id: string; revision: number } | null>(null);

	const load = useCallback(async () => {
		setLoadState('loading');
		setErrorMessage('');
		try {
			const data = await adapter.loadHistory();
			setSnapshot(data);
			setLoadState('ready');
		} catch (error) {
			setLoadState('error');
			setErrorMessage(
				error instanceof Error
					? error.message
					: 'Riwayat keputusan belum dapat dimuat. Silakan coba lagi.'
			);
		}
	}, [adapter]);

	useEffect(() => {
		void load();
	}, [load]);

	if (loadState === 'loading') {
		return (
			<section className="dh-shell" aria-busy="true" aria-label="Memuat riwayat keputusan">
				<header className="dh-header">
					<h1 className="dh-title">Riwayat keputusan</h1>
					<p className="dh-subtitle">Memuat catatan keputusan dan asumsinya…</p>
				</header>
			</section>
		);
	}

	if (loadState === 'error' || !snapshot) {
		return (
			<section className="dh-shell" aria-label="Gagal memuat riwayat keputusan">
				<header className="dh-header">
					<h1 className="dh-title">Riwayat keputusan</h1>
				</header>
				<div className="dh-card" role="alert">
					<p className="dh-desc">{errorMessage || 'Riwayat keputusan belum dapat dimuat.'}</p>
					<div className="dh-actions">
						<Button variant="primary" onClick={() => void load()}>
							Coba muat ulang
						</Button>
					</div>
				</div>
			</section>
		);
	}

	const visibleEntries = filterEntriesByPeriod(snapshot.entries, selectedPeriod);
	const selectedRevision: DecisionHistoryEntry | null = activeKey
		? findExactRevision(snapshot.entries, activeKey.id, activeKey.revision)
		: null;

	return (
		<section className="dh-shell" aria-label="Riwayat keputusan pengguna">
			<header className="dh-header">
				<h1 className="dh-title">Riwayat keputusan</h1>
				<p className="dh-subtitle">{snapshot.businessName}</p>
				<p className="dh-desc">
					Telusuri setiap revisi keputusan beserta status persetujuan, pelaksanaan, dan asumsi
					yang dipakai saat dibuat.
				</p>
			</header>

			<div className="dh-card dh-filter">
				<label htmlFor="period-filter">Pilih periode</label>
				<select
					id="period-filter"
					value={selectedPeriod}
					onChange={(event) => {
						setSelectedPeriod(event.target.value);
						setActiveKey(null);
					}}
				>
					<option value="semua">Semua periode</option>
					{snapshot.periods.map((period) => (
						<option key={period.key} value={period.key}>
							{period.label}
						</option>
					))}
				</select>
			</div>

			{selectedRevision && (
				<article
					className="dh-card"
					aria-label={`Detail revisi ${selectedRevision.revision} untuk ${selectedRevision.title}`}
				>
					<h2 className="dh-item-title">
						{selectedRevision.title} (Revisi {selectedRevision.revision})
					</h2>
					<p className="dh-meta">{selectedRevision.summary}</p>
					<p className="dh-meta">
						<strong>Periode:</strong> {selectedRevision.periodLabel} · <strong>Tanggal:</strong>{' '}
						{selectedRevision.decidedAt}
					</p>
					<p className="dh-meta">
						<strong>Persetujuan:</strong> {getApprovalLabel(selectedRevision.approvalStatus)} ·{' '}
						<strong>Pelaksanaan:</strong> {getExecutionLabel(selectedRevision.executionStatus)}
					</p>
					<p className="dh-meta">
						<strong>Perkiraan kas akhir:</strong>{' '}
						{formatRupiah(selectedRevision.projectedClosingCash)} · <strong>Batas aman:</strong>{' '}
						{formatRupiah(selectedRevision.reserveLimit)}
					</p>
					<div>
						<p className="dh-meta">
							<strong>Asumsi saat dibuat:</strong>
						</p>
						<ul className="dh-assumptions">
							{selectedRevision.assumptions.map((item) => (
								<li key={`${item.label}-${item.value}`}>
									{item.label}: {item.value}
								</li>
							))}
						</ul>
					</div>
					<div className="dh-actions">
						<Button variant="secondary" onClick={() => setActiveKey(null)}>
							Tutup detail revisi
						</Button>
					</div>
				</article>
			)}

			{visibleEntries.length === 0 ? (
				<div className="dh-card" role="status">
					<h2 className="dh-item-title">Belum ada keputusan pada periode ini</h2>
					<p className="dh-desc">
						Pilih periode lain atau tampilkan semua periode untuk melihat riwayat yang tersedia.
					</p>
					<div className="dh-actions">
						<Button variant="secondary" onClick={() => setSelectedPeriod('semua')}>
							Tampilkan semua periode
						</Button>
					</div>
				</div>
			) : (
				<ul className="dh-list">
					{visibleEntries.map((entry) => {
						const approvalClass =
							entry.approvalStatus === 'disetujui'
								? 'is-approved'
								: entry.approvalStatus === 'ditolak'
									? 'is-rejected'
									: '';
						return (
							<li key={`${entry.id}-rev-${entry.revision}`} className="dh-card">
								<h2 className="dh-item-title">
									{entry.title} (Revisi {entry.revision})
								</h2>
								<p className="dh-meta">
									{entry.periodLabel} · {entry.decidedAt}
								</p>
								<div className="dh-badges">
									<span className={`dh-badge ${approvalClass}`}>
										Persetujuan: {getApprovalLabel(entry.approvalStatus)}
									</span>
									<span className="dh-badge">
										Pelaksanaan: {getExecutionLabel(entry.executionStatus)}
									</span>
								</div>
								<p className="dh-meta">{entry.summary}</p>
								<div className="dh-actions">
									<Button
										variant="secondary"
										onClick={() => setActiveKey({ id: entry.id, revision: entry.revision })}
									>
										Lihat revisi {entry.revision}
									</Button>
								</div>
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
}
