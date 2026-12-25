import type {
	ActionPlanAdapter,
	ActionPlanDraft,
	ActionPlanLoadResult
} from '$lib/contracts/action-plan';

/**
 * Adapter produksi untuk memuat draf rencana tindakan usaha.
 * Tidak menyertakan data contoh atau fallback sintetis.
 */
export function createHttpActionPlanAdapter(basePath = '/api/v1'): ActionPlanAdapter {
	return {
		async loadCurrentPlan(businessId: string, planId?: string): Promise<ActionPlanLoadResult> {
			const encodedBusiness = encodeURIComponent(businessId);
			const url = planId
				? `${basePath}/businesses/${encodedBusiness}/plans/${encodeURIComponent(planId)}`
				: `${basePath}/businesses/${encodedBusiness}/plans/latest`;
			try {
				const response = await fetch(url, {
					method: 'GET',
					headers: { Accept: 'application/json' }
				});

				if (response.status === 404) {
					return {
						ok: true,
						empty: true
					};
				}

				if (!response.ok) {
					return {
						ok: false,
						errorMessage:
							'Draf rencana belum dapat dimuat saat ini. Periksa kembali koneksi Anda atau buka halaman Usaha.'
					};
				}

				const data = (await response.json()) as ActionPlanDraft;
				if (!data || data.businessId !== businessId || !data.planId ||
					(planId && data.planId !== planId) || !Number.isSafeInteger(data.revision) ||
					!data.initialCondition || !data.riskScenario || !data.simulationRef ||
					!Array.isArray(data.steps) || !Array.isArray(data.assumptions) ||
					!Array.isArray(data.rejectedAlternatives) ||
					![data.initialCondition.baselinePrice, data.initialCondition.baselineEndingCash,
						data.initialCondition.reserveLimit].every(Number.isSafeInteger)) {
					return {
						ok: false,
						errorMessage: 'Draf belum lengkap atau tidak sesuai dengan usaha aktif.'
					};
				}

				return {
					ok: true,
					plan: data
				};
			} catch {
				return {
					ok: false,
					errorMessage:
						'Tidak dapat terhubung ke layanan rencana. Anda tetap dapat menghitung pilihan secara manual di Usaha.'
				};
			}
		}
	};
}
