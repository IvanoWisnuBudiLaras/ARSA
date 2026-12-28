'use client';

import { useEffect, useRef, useState } from 'react';
import { createHttpApprovalAdapter } from '$lib/adapters/approval';
import { Button } from '$lib/components/Button';
import type {
	ApprovalAdapter,
	ApprovalCandidate,
	DecisionChoice,
	DecisionRecord
} from '$lib/contracts/approval';
import {
	buildDecisionIdempotencyKey,
	evaluateApprovalEligibility
} from '$lib/utils/approval';
import { formatRupiah } from '$lib/utils/format';
import './approval.css';

interface ApprovalPanelProps {
	businessId?: string;
	planId?: string;
	adapter?: ApprovalAdapter;
}

const defaultAdapter = createHttpApprovalAdapter();

export function ApprovalPanel({
	businessId = 'usaha-aktif',
	planId,
	adapter = defaultAdapter
}: ApprovalPanelProps) {
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [sessionExpired, setSessionExpired] = useState(false);
	const [candidate, setCandidate] = useState<ApprovalCandidate | null>(null);
	const [reviewedRevision, setReviewedRevision] = useState<number | null>(null);
	const [reviewedHash, setReviewedHash] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [decision, setDecision] = useState<DecisionRecord | null>(null);

	const inFlightRef = useRef(false);
	const summaryHeadingRef = useRef<HTMLHeadingElement | null>(null);

	async function loadCandidate(isRefresh = false) {
		setLoading(true);
		setSubmitError(null);
		const params = new URLSearchParams(window.location.search);
		const target = planId ?? params.get('planId') ?? undefined;
		const result = await adapter.loadPendingDecision(businessId, target);
		if (!result.ok) {
			setLoadError(result.errorMessage ?? 'Data persetujuan belum dapat dimuat.');
			setSessionExpired(Boolean(result.sessionExpired));
			setCandidate(null);
		} else if (result.empty || !result.candidate) {
			setLoadError(null);
			setSessionExpired(false);
			setCandidate(null);
		} else {
			setLoadError(null);
			setSessionExpired(false);
			setCandidate(result.candidate);
			if (!isRefresh) {
				setReviewedRevision(params.has('revision') ? Number(params.get('revision')) : result.candidate.revision);
				setReviewedHash(result.candidate.parameterHash);
			}
		}
		setLoading(false);
	}

	useEffect(() => {
		void loadCandidate(false);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [businessId, planId]);

	useEffect(() => {
		if (!loading && candidate) {
			summaryHeadingRef.current?.focus();
		}
	}, [loading, candidate]);

	if (loading) {
		return (
			<section className="approval-shell" aria-busy="true">
				<div className="approval-card">
					<h1 className="approval-title">Memuat ringkasan persetujuan...</h1>
					<p>Sedang memeriksa revisi dan izin usaha.</p>
				</div>
			</section>
		);
	}

	if (loadError) {
		return (
			<section className="approval-shell">
				<div className="approval-card" role="alert">
					<h1 className="approval-title">
						{sessionExpired ? 'Sesi masuk berakhir' : 'Persetujuan belum dapat dimuat'}
					</h1>
					<p>{loadError}</p>
					<div className="approval-actions">
						{sessionExpired ? (
							<Button variant="primary" href="/masuk">
								Masuk kembali
							</Button>
						) : (
							<Button variant="primary" onClick={() => void loadCandidate(false)}>
								Muat ulang
							</Button>
						)}
						<Button variant="secondary" href="/rencana/draf">
							Kembali ke draf
						</Button>
					</div>
				</div>
			</section>
		);
	}

	if (!candidate) {
		return (
			<section className="approval-shell">
				<div className="approval-card">
					<h1 className="approval-title">Belum ada rencana menunggu persetujuan</h1>
					<p>Susun atau tinjau draf rencana terlebih dahulu sebelum mengambil keputusan.</p>
					<div className="approval-actions">
						<Button variant="primary" href="/rencana/draf">
							Lihat draf rencana
						</Button>
						<Button variant="secondary" href="/rencana">
							Buka percakapan
						</Button>
					</div>
				</div>
			</section>
		);
	}

	const eligibility = evaluateApprovalEligibility(
		candidate,
		reviewedRevision ?? candidate.revision,
		reviewedHash ?? candidate.parameterHash
	);

	async function handleDecide(choice: DecisionChoice) {
		if (!candidate || inFlightRef.current || decision) {
			return;
		}
		const currentEligibility = evaluateApprovalEligibility(
			candidate,
			reviewedRevision ?? candidate.revision,
			reviewedHash ?? candidate.parameterHash
		);
		if (!currentEligibility.allowed) {
			setSubmitError(currentEligibility.message);
			return;
		}

		inFlightRef.current = true;
		setSubmitting(true);
		setSubmitError(null);

		try {
			const res = await adapter.submitDecision({
				businessId: candidate.businessId,
				planId: candidate.planId,
				revision: candidate.revision,
				parameterHash: candidate.parameterHash,
				choice,
				idempotencyKey: buildDecisionIdempotencyKey(
					candidate.planId,
					candidate.revision,
					choice
				)
			});

			if (!res.ok || !res.decision) {
				if (res.conflict) {
					setReviewedRevision(-1);
					await loadCandidate(true);
					return;
				}
				if (res.sessionExpired || res.expired || res.forbidden) {
					setLoadError(res.errorMessage ?? 'Tinjau ulang rencana sebelum memutuskan.');
					setCandidate(null);
				}
				if (res.sessionExpired) {
					setSessionExpired(true);
				}
				setSubmitError(res.errorMessage ?? 'Keputusan belum dapat disimpan.');
				return;
			}

			setDecision(res.decision);
		} finally {
			inFlightRef.current = false;
			setSubmitting(false);
		}
	}

	function handleAcceptLatestRevision() {
		if (!candidate) return;
		setReviewedRevision(candidate.revision);
		setReviewedHash(candidate.parameterHash);
		setSubmitError(null);
	}

	return (
		<section className="approval-shell" aria-label="Konfirmasi persetujuan rencana">
			<div className="approval-card">
				<header className="approval-header">
					<div>
						<h1 ref={summaryHeadingRef} tabIndex={-1} className="approval-title">
							Tinjau dan Putuskan Rencana
						</h1>
						<p className="approval-meta">
							{candidate.businessName} · {candidate.periodLabel} · Revisi {candidate.revision} ·
							Peran: {candidate.actorName}
						</p>
					</div>
				</header>

				<div className="sr-only" role="status" aria-live="polite">
					{submitting
						? 'Sedang mencatat keputusan Anda.'
						: decision
							? decision.choice === 'approve'
								? `Rencana revisi ${decision.revision} disetujui.`
								: `Rencana revisi ${decision.revision} ditolak dan tidak dijalankan.`
							: !eligibility.allowed
								? eligibility.message
								: ''}
				</div>

				{!eligibility.allowed && !decision && (
					<div
						className={`approval-banner ${
							eligibility.reasonCode === 'revision_mismatch'
								? 'approval-banner-warning'
								: 'approval-banner-critical'
						}`}
						role="alert"
					>
						<p>{eligibility.message}</p>
						{eligibility.reasonCode === 'revision_mismatch' && (
							<div className="approval-actions">
								<Button variant="secondary" onClick={handleAcceptLatestRevision}>
									Gunakan angka revisi terbaru
								</Button>
							</div>
						)}
					</div>
				)}

				{submitError && (
					<div className="approval-banner approval-banner-critical" role="alert">
						{submitError}
					</div>
				)}

				{decision && (
					<div className="approval-banner approval-banner-stable" role="status">
						{decision.choice === 'approve'
							? `Keputusan disetujui untuk revisi ${decision.revision}.`
							: `Rencana revisi ${decision.revision} ditolak. Tidak ada tindakan yang dijalankan.`}
					</div>
				)}

				<div className="approval-summary-box">
					<p>
						<strong>Ringkasan keputusan:</strong> {candidate.decisionSummary}
					</p>
					<p>
						<strong>Dampak perkiraan:</strong> {candidate.impactSummary}
					</p>
					<dl className="approval-dl">
						<div className="approval-dl-item">
							<dt>Harga jual</dt>
							<dd>{formatRupiah(candidate.parameters.unitPrice)}</dd>
						</div>
						<div className="approval-dl-item">
							<dt>Perkiraan terjual</dt>
							<dd>{candidate.parameters.volume} porsi</dd>
						</div>
						<div className="approval-dl-item">
							<dt>Perkiraan kas akhir</dt>
							<dd>{formatRupiah(candidate.parameters.projectedCash)}</dd>
						</div>
						<div className="approval-dl-item">
							<dt>Biaya tindakan</dt>
							<dd>
								{candidate.parameters.actionCost !== null
									? formatRupiah(candidate.parameters.actionCost)
									: 'Belum diketahui'}
							</dd>
						</div>
					</dl>
				</div>

				<div className="approval-actions">
					{decision ? (
						<>
							{decision.choice === 'approve' && (
								<Button variant="primary" href="/rencana/progres">
									Pantau progres pelaksanaan
								</Button>
							)}
							<Button variant="secondary" href="/rencana/draf">
								Kembali ke draf
							</Button>
						</>
					) : (
						<>
							<Button
								variant="primary"
								disabled={!eligibility.allowed || submitting}
								onClick={() => void handleDecide('approve')}
							>
								{submitting ? 'Menyimpan keputusan...' : 'Setujui rencana'}
							</Button>
							<Button
								variant="secondary"
								disabled={!eligibility.allowed || submitting}
								onClick={() => void handleDecide('reject')}
							>
								Tolak
							</Button>
							<Button variant="ghost" href="/rencana/draf">
								Ubah
							</Button>
						</>
					)}
				</div>
			</div>
		</section>
	);
}
