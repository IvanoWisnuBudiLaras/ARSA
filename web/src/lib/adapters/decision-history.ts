import type {
	DecisionHistoryAdapter,
	DecisionHistorySnapshot
} from '$lib/contracts/decision-history';
import { isValidDecisionHistorySnapshot } from '$lib/utils/decision-history';

export class DecisionHistoryApiError extends Error {
	readonly status: number;

	constructor(message: string, status = 0) {
		super(message);
		this.name = 'DecisionHistoryApiError';
		this.status = status;
	}
}

function getBaseUrl(): string {
	return (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(/\/+$/, '');
}

export function createHttpDecisionHistoryAdapter(
	businessId = 'usaha-aktif'
): DecisionHistoryAdapter {
	const endpoint = `${getBaseUrl()}/api/v1/businesses/${encodeURIComponent(businessId)}/decisions/history`;

	return {
		async loadHistory(signal?: AbortSignal): Promise<DecisionHistorySnapshot> {
			let response: Response;
			try {
				response = await fetch(endpoint, { method: 'GET', signal });
			} catch {
				throw new DecisionHistoryApiError(
					'Riwayat keputusan belum dapat dimuat karena koneksi terputus. Silakan coba lagi.'
				);
			}
			if (!response.ok) {
				throw new DecisionHistoryApiError(
					'Riwayat keputusan usaha belum tersedia saat ini.',
					response.status
				);
			}
			const text = await response.text();
			let data: unknown = null;
			try {
				data = text ? JSON.parse(text) : null;
			} catch {
				throw new DecisionHistoryApiError(
					'Respons server belum dapat dibaca. Silakan coba lagi.',
					response.status
				);
			}
			if (!isValidDecisionHistorySnapshot(data)) {
				throw new DecisionHistoryApiError(
					'Format riwayat keputusan belum sesuai. Silakan coba muat ulang.',
					response.status
				);
			}
			return data;
		}
	};
}
