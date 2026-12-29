import type {
	LoadWorkspaceInput,
	SimulationWorkspaceAdapter,
	SimulationWorkspaceResult
} from '$lib/contracts/simulation-workspace';
import { sanitizeWorkspaceResponse } from '$lib/utils/simulation-workspace';

/**
 * Adapter produksi ruang kerja simulasi.
 * Tidak memuat data contoh atau hasil simulasi sintetis.
 */
export function createHttpSimulationWorkspaceAdapter(
	basePath = '/api/v1'
): SimulationWorkspaceAdapter {
	return {
		async loadWorkspace(input: LoadWorkspaceInput): Promise<SimulationWorkspaceResult> {
			const query = input.version !== undefined ? `?version=${input.version}` : '';
			const url = `${basePath}/businesses/${encodeURIComponent(input.businessId)}/risks/${encodeURIComponent(input.riskId)}/simulation-workspace${query}`;

			try {
				const response = await fetch(url, {
					method: 'GET',
					headers: { Accept: 'application/json' }
				});

				if (!response.ok) {
					return {
						ok: false,
						errorMessage:
							response.status === 404
								? 'Risiko yang dipilih belum dapat dibuka. Kembali ke halaman Risiko atau lengkapi data usaha.'
								: 'Ruang kerja simulasi belum dapat dimuat. Data Anda tetap aman; coba lagi atau kembali ke halaman Risiko.'
					};
				}

				let raw: unknown;
				try {
					raw = (await response.json()) as unknown;
				} catch {
					return {
						ok: false,
						errorMessage:
							'Data ruang kerja simulasi belum lengkap atau tidak sesuai dengan usaha aktif.'
					};
				}
				const parsed = sanitizeWorkspaceResponse(raw, input);
				if (!parsed) {
					return {
						ok: false,
						errorMessage:
							'Data ruang kerja simulasi belum lengkap atau tidak sesuai dengan usaha aktif.'
					};
				}

				return {
					ok: true,
					response: parsed
				};
			} catch {
				return {
					ok: false,
					errorMessage:
						'Tidak dapat terhubung ke layanan simulasi. Periksa koneksi Anda lalu coba lagi.'
				};
			}
		}
	};
}
