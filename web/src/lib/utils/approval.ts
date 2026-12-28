import type { ApprovalCandidate, ApprovalEligibility } from '$lib/contracts/approval';

/**
 * Memeriksa kelayakan otorisasi, masa berlaku, dan keutuhan revisi
 * di sisi logika (tidak bergantung pada kondisi tombol UI semata).
 */
export function evaluateApprovalEligibility(
	candidate: ApprovalCandidate,
	reviewedRevision: number,
	reviewedParameterHash: string,
	nowMs: number = Date.now()
): ApprovalEligibility {
	if (candidate.sessionValid !== true) {
		return {
			allowed: false,
			reasonCode: 'session_expired',
			message: 'Sesi masuk Anda telah berakhir. Silakan masuk kembali sebelum memutuskan.'
		};
	}

	if (candidate.actorRole !== 'pemilik') {
		return {
			allowed: false,
			reasonCode: 'role_forbidden',
			message:
				'Hanya pemilik usaha yang memiliki izin menyetujui atau menolak rencana. Peran Anda hanya dapat melihat ringkasan.'
		};
	}

	if (
		candidate.revision !== reviewedRevision ||
		candidate.parameterHash !== reviewedParameterHash
	) {
		return {
			allowed: false,
			reasonCode: 'revision_mismatch',
			message:
				'Revisi atau angka rencana telah berubah sejak terakhir ditinjau. Tinjau ulang angka terbaru sebelum memutuskan.'
		};
	}

	const expiryMs = Date.parse(candidate.expiresAt);
	if (!Number.isFinite(expiryMs) || expiryMs <= nowMs) {
		return {
			allowed: false,
			reasonCode: 'expired',
			message: 'Masa berlaku persetujuan untuk revisi ini telah berakhir. Perlu tinjauan ulang.'
		};
	}

	if (!Number.isSafeInteger(candidate.parameters?.actionCost) || (candidate.parameters?.actionCost ?? -1) < 0) {
		return {
			allowed: false,
			reasonCode: 'cost_unknown',
			message: 'Biaya tindakan belum diketahui sehingga rencana belum dapat disetujui.'
		};
	}

	return {
		allowed: true,
		reasonCode: 'ok',
		message: 'Siap diputuskan oleh pemilik usaha.'
	};
}

export function buildDecisionIdempotencyKey(
	planId: string,
	revision: number,
	choice: 'approve' | 'reject'
): string {
	return `arsa-decision-${planId}-rev${revision}-${choice}`;
}
