import type {
	ApprovalAdapter,
	ApprovalCandidate,
	ApprovalLoadResult,
	ApprovalSubmitResult,
	DecisionRecord,
	SubmitDecisionInput
} from '$lib/contracts/approval';

/**
 * Adapter produksi untuk persetujuan keputusan pemilik usaha.
 * Tidak menyertakan data contoh atau fallback sintetis.
 */
export function createHttpApprovalAdapter(basePath = '/api/v1'): ApprovalAdapter {
	return {
		async loadPendingDecision(businessId: string, planId?: string): Promise<ApprovalLoadResult> {
			const encodedBusiness = encodeURIComponent(businessId);
			const url = planId
				? `${basePath}/businesses/${encodedBusiness}/plans/${encodeURIComponent(planId)}`
				: `${basePath}/businesses/${encodedBusiness}/plans/latest`;
			try {
				const response = await fetch(url + '?view=approval', {
					method: 'GET',
					headers: { Accept: 'application/json' }
				});
				if (response.status === 401) {
					return {
						ok: false,
						sessionExpired: true,
						errorMessage: 'Sesi masuk Anda telah berakhir. Silakan masuk kembali untuk meninjau.'
					};
				}
				if (response.status === 404) {
					return { ok: true, empty: true };
				}
				if (!response.ok) {
					return {
						ok: false,
						errorMessage: 'Data persetujuan belum dapat dimuat. Coba periksa kembali beberapa saat lagi.'
					};
				}
				const candidate = (await response.json()) as ApprovalCandidate;
				if (!candidate || candidate.businessId !== businessId ||
					!candidate.planId || (planId && candidate.planId !== planId) ||
					!Number.isSafeInteger(candidate.revision) || candidate.revision < 1 ||
					typeof candidate.parameterHash !== 'string' || !candidate.parameterHash.trim() ||
					!candidate.parameters || ![candidate.parameters.unitPrice, candidate.parameters.volume,
						candidate.parameters.projectedCash, candidate.parameters.reserveLimit].every(Number.isSafeInteger) ||
					(candidate.parameters.actionCost !== null &&
						(!Number.isSafeInteger(candidate.parameters.actionCost) || candidate.parameters.actionCost < 0))) {
					return {
						ok: false,
						errorMessage: 'Rencana belum lengkap atau tidak sesuai dengan usaha aktif.'
					};
				}
				return { ok: true, candidate };
			} catch {
				return {
					ok: false,
					errorMessage: 'Koneksi ke layanan persetujuan terputus. Coba muat ulang halaman ini.'
				};
			}
		},

		async submitDecision(input: SubmitDecisionInput): Promise<ApprovalSubmitResult> {
			const url = `${basePath}/businesses/${encodeURIComponent(input.businessId)}/plans/${encodeURIComponent(input.planId)}/decisions`;
			try {
				const response = await fetch(url, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						'Idempotency-Key': input.idempotencyKey
					},
					body: JSON.stringify({
						revision: input.revision,
						parameter_hash: input.parameterHash,
						choice: input.choice
					})
				});

				if (response.status === 401) {
					return {
						ok: false,
						sessionExpired: true,
						errorMessage: 'Sesi Anda telah berakhir. Masuk kembali sebelum menyimpan keputusan.'
					};
				}
				if (response.status === 403) {
					return {
						ok: false,
						forbidden: true,
						errorMessage: 'Hanya pemilik usaha yang berhak menyetujui atau menolak rencana ini.'
					};
				}
				if (response.status === 409) {
					return {
						ok: false,
						conflict: true,
						errorMessage:
							'Revisi atau angka rencana telah berubah. Muat revisi terbaru sebelum memutuskan kembali.'
					};
				}
				if (response.status === 410) {
					return {
						ok: false,
						expired: true,
						errorMessage: 'Batas waktu persetujuan untuk revisi ini sudah berakhir.'
					};
				}
				if (!response.ok) {
					return {
						ok: false,
						errorMessage:
							'Keputusan belum dapat dipastikan tersimpan. Periksa status sebelum mengirim ulang.'
					};
				}

				const data = (await response.json()) as {
					decision_id?: string;
					decisionId?: string;
					revision: number;
					choice: 'approve' | 'reject';
					execution: DecisionRecord['execution'];
				};

				const id = data?.decisionId ?? data?.decision_id;
				if (typeof id !== 'string' || !id.trim() || data.choice !== input.choice ||
					data.revision !== input.revision ||
					(input.choice === 'reject' ? data.execution !== 'not_applicable'
						: !['unreported', 'executed', 'not_executed'].includes(data.execution))) {
					return { ok: false, errorMessage: 'Keputusan belum dapat dipastikan. Periksa status sebelum mencoba kembali.' };
				}
				const decision: DecisionRecord = {
					decisionId: id,
					revision: data.revision,
					choice: data.choice,
					execution: input.choice === 'reject' ? 'not_applicable' : data.execution
				};

				return { ok: true, decision };
			} catch {
				return {
					ok: false,
					errorMessage:
						'Koneksi terputus saat mengirim keputusan. Periksa status agar keputusan tidak ganda.'
				};
			}
		}
	};
}
