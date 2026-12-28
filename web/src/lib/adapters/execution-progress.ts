import type {
	ExecutionProgressAdapter,
	ExecutionProgressEvent,
	ExecutionProgressFetchResult
} from '$lib/contracts/execution-progress';

/**
 * Adapter produksi untuk membaca status progres eksekusi agen.
 * Hanya membaca status tanpa memicu tindakan ulang atau menyimpan data contoh.
 */
export function createHttpExecutionProgressAdapter(
	basePath = '/api/v1'
): ExecutionProgressAdapter {
	return {
		async fetchStatus(
			businessId: string,
			runId?: string
		): Promise<ExecutionProgressFetchResult> {
			const encodedBusiness = encodeURIComponent(businessId);
			const url = runId
				? `${basePath}/businesses/${encodedBusiness}/plans/${encodeURIComponent(runId)}/status`
				: `${basePath}/businesses/${encodedBusiness}/plans/latest/status`;

			try {
				const response = await fetch(url, {
					method: 'GET',
					headers: { Accept: 'application/json' }
				});

				if (response.status === 404) {
					return { ok: true, empty: true };
				}

				if (!response.ok) {
					return {
						ok: false,
						disconnected: true,
						errorMessage:
							'Status terbaru belum dapat diperiksa. Periksa koneksi Anda lalu coba periksa ulang.'
					};
				}

				const event = (await response.json()) as ExecutionProgressEvent;
				if (!event || event.businessId !== businessId || !event.runId ||
					(runId && event.runId !== runId) || !Number.isSafeInteger(event.sequence) ||
					typeof event.persistedConfirmation !== 'boolean' || !Array.isArray(event.activities) ||
					!event.activities.every(item => typeof item === 'string')) {
					return {
						ok: false,
						errorMessage: 'Status belum dapat dipastikan untuk proses ini.'
					};
				}

				return { ok: true, event };
			} catch {
				return {
					ok: false,
					disconnected: true,
					errorMessage:
						'Koneksi terputus. Anda dapat memeriksa ulang status tanpa menggandakan tindakan.'
				};
			}
		}
	};
}
