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
				if (!data || data.businessId !== businessId) {
					return {
						ok: false,
						errorMessage: 'Data rencana tidak sesuai dengan usaha yang sedang aktif.'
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
