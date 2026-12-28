'use client';

import { useEffect, useRef, useState } from 'react';
import { createHttpExecutionProgressAdapter } from '$lib/adapters/execution-progress';
import { Button } from '$lib/components/Button';
import type {
	ExecutionProgressAdapter,
	ExecutionProgressState
} from '$lib/contracts/execution-progress';
import {
	applyProgressEvent,
	PROGRESS_STATUS_LABELS
} from '$lib/utils/execution-progress';
import './execution-progress.css';

interface ExecutionProgressProps {
	businessId?: string;
	runId?: string;
	adapter?: ExecutionProgressAdapter;
}

const defaultAdapter = createHttpExecutionProgressAdapter();

export function ExecutionProgress({
	businessId = 'usaha-aktif',
	runId,
	adapter = defaultAdapter
}: ExecutionProgressProps) {
	const [loading, setLoading] = useState(true);
	const [checking, setChecking] = useState(false);
	const generation = useRef(0);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [state, setState] = useState<ExecutionProgressState | null>(null);

	const inFlightRef = useRef(false);

	async function refreshStatus() {
		if (inFlightRef.current) return;
		const request = generation.current;
		inFlightRef.current = true;
		setChecking(true);

		try {
			const res = await adapter.fetchStatus(businessId, runId);
			if (request !== generation.current) return;
			if (!res.ok) {
				setErrorMessage(
					res.errorMessage ??
						'Status terbaru belum dapat diperiksa. Coba periksa ulang beberapa saat lagi.'
				);
				return;
			}

			setErrorMessage(null);
			if (res.empty || !res.event) {
				setState(null);
				return;
			}
			const incoming = res.event;
			setState((prev) => applyProgressEvent(prev, incoming));
		} finally {
			if (request === generation.current) {
				inFlightRef.current = false;
				setChecking(false);
				setLoading(false);
			}
		}
	}

	useEffect(() => {
		setState(null);
		setLoading(true);
		void refreshStatus();
		return () => {
			generation.current++;
			inFlightRef.current = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [businessId, runId]);

	if (loading && !state) {
		return (
			<section className="progress-shell" aria-busy="true">
				<div className="progress-card">
					<h1 className="progress-title">Memeriksa status pelaksanaan...</h1>
					<p>Sedang membaca catatan status terbaru tanpa mengulang tindakan.</p>
				</div>
			</section>
		);
	}

	if (!state) {
		return (
			<section className="progress-shell">
				<div className="progress-card">
					<h1 className="progress-title">Belum ada pelaksanaan yang berjalan</h1>
					<p>
						{errorMessage ??
							'Belum ada proses rencana yang aktif saat ini. Anda dapat memulai dari percakapan atau draf rencana.'}
					</p>
					<div className="progress-actions">
						<Button variant="primary" onClick={() => void refreshStatus()} disabled={checking}>
							{checking ? 'Memeriksa status...' : 'Periksa ulang status'}
						</Button>
						<Button variant="secondary" href="/rencana">
							Kembali ke percakapan
						</Button>
					</div>
				</div>
			</section>
		);
	}

	return (
		<section className="progress-shell" aria-label="Progres pelaksanaan rencana">
			<div className="progress-card">
				<header className="progress-header">
					<div>
						<h1 className="progress-title">{state.headline}</h1>
						<p className="progress-meta">
							Tahap ke-{state.sequence} · Pembaruan terakhir terverifikasi
						</p>
					</div>
					<span className={`progress-badge progress-badge-${state.status}`}>
						{PROGRESS_STATUS_LABELS[state.status]}
					</span>
				</header>

				<div className="sr-only" role="status" aria-live="polite">
					{`${PROGRESS_STATUS_LABELS[state.status]}. ${state.headline}`}
				</div>

				{errorMessage && (
					<div className="progress-alert progress-alert-error" role="alert">
						{errorMessage}
					</div>
				)}

				{state.uncertainResult && (
					<div className="progress-alert" role="alert">
						Hasil belum dapat dipastikan tersimpan. Tekan Periksa ulang status untuk memastikan
						keputusan tercatat.
					</div>
				)}

				{state.status === 'failed' && state.errorSummary && (
					<div className="progress-alert progress-alert-error" role="alert">
						{state.errorSummary}
					</div>
				)}

				{state.activities.length > 0 && (
					<div>
						<h2>Ringkasan aktivitas</h2>
						<ul className="progress-activities">
							{state.activities.map((item, idx) => (
								<li key={idx}>{item}</li>
							))}
						</ul>
					</div>
				)}

				<div className="progress-actions">
					<Button variant="primary" onClick={() => void refreshStatus()} disabled={checking}>
						{checking ? 'Memeriksa status...' : 'Periksa ulang status'}
					</Button>
					{!state.uncertainResult && (state.status === 'awaiting_approval' || state.status === 'needs_input') && (
						<Button variant="secondary" href="/rencana/persetujuan">
							Buka persetujuan
						</Button>
					)}
					<Button variant="ghost" href="/rencana">
						Kembali ke percakapan
					</Button>
				</div>
			</div>
		</section>
	);
}
