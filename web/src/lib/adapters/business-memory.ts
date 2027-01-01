import type {
	BusinessMemoryAdapter,
	BusinessMemoryItem,
	BusinessMemorySnapshot
} from '$lib/contracts/business-memory';
import { isValidMemoryItem, isValidMemorySnapshot } from '$lib/utils/business-memory';

export class BusinessMemoryApiError extends Error {
	readonly status: number;

	constructor(message: string, status = 0) {
		super(message);
		this.name = 'BusinessMemoryApiError';
		this.status = status;
	}
}

function getBaseUrl(): string {
	return (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(/\/+$/, '');
}

async function readJson(response: Response): Promise<unknown> {
	const text = await response.text();
	if (!text) return null;
	try {
		return JSON.parse(text);
	} catch {
		throw new BusinessMemoryApiError(
			'Respons server belum dapat dibaca. Silakan coba lagi.',
			response.status
		);
	}
}

export function createHttpBusinessMemoryAdapter(
	businessId = 'usaha-aktif'
): BusinessMemoryAdapter {
	const encodedBusinessId = encodeURIComponent(businessId);
	const basePath = `${getBaseUrl()}/api/v1/businesses/${encodedBusinessId}/memory`;

	return {
		async loadSnapshot(signal?: AbortSignal): Promise<BusinessMemorySnapshot> {
			let response: Response;
			try {
				response = await fetch(basePath, { method: 'GET', signal });
			} catch {
				throw new BusinessMemoryApiError(
					'Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.'
				);
			}
			if (!response.ok) {
				throw new BusinessMemoryApiError(
					'Informasi yang diingat ARSA belum dapat dimuat.',
					response.status
				);
			}
			const data = await readJson(response);
			if (!isValidMemorySnapshot(data)) {
				throw new BusinessMemoryApiError(
					'Format data memori usaha belum sesuai. Silakan coba muat ulang.',
					response.status
				);
			}
			return data;
		},

		async updateItemValue(id: string, value: string): Promise<BusinessMemoryItem> {
			let response: Response;
			try {
				response = await fetch(`${basePath}/${encodeURIComponent(id)}`, {
					method: 'PATCH',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ value })
				});
			} catch {
				throw new BusinessMemoryApiError(
					'Perubahan belum dapat disimpan karena koneksi terputus.'
				);
			}
			if (!response.ok) {
				throw new BusinessMemoryApiError(
					'Perubahan nilai belum dapat disimpan. Nilai lama tetap digunakan.',
					response.status
				);
			}
			const data = await readJson(response);
			if (!isValidMemoryItem(data)) {
				throw new BusinessMemoryApiError(
					'Respons penyimpanan tidak valid. Nilai lama tetap dipertahankan.',
					response.status
				);
			}
			return data;
		},

		async updateItemPermission(id: string, allowed: boolean): Promise<BusinessMemoryItem> {
			let response: Response;
			try {
				response = await fetch(`${basePath}/${encodeURIComponent(id)}/permission`, {
					method: 'PATCH',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ allowedForPersonalization: allowed })
				});
			} catch {
				throw new BusinessMemoryApiError(
					'Izin penggunaan belum dapat diubah karena koneksi terputus.'
				);
			}
			if (!response.ok) {
				throw new BusinessMemoryApiError(
					'Izin penggunaan belum dapat diperbarui. Pengaturan sebelumnya tetap berlaku.',
					response.status
				);
			}
			const data = await readJson(response);
			if (!isValidMemoryItem(data)) {
				throw new BusinessMemoryApiError(
					'Respons pembaruan izin tidak valid. Pengaturan sebelumnya tetap berlaku.',
					response.status
				);
			}
			return data;
		},

		async deleteItem(id: string): Promise<void> {
			let response: Response;
			try {
				response = await fetch(`${basePath}/${encodeURIComponent(id)}`, {
					method: 'DELETE'
				});
			} catch {
				throw new BusinessMemoryApiError(
					'Catatan belum dapat dihapus karena koneksi terputus. Catatan masih tersimpan.'
				);
			}
			if (!response.ok) {
				throw new BusinessMemoryApiError(
					'Catatan belum dapat dihapus saat ini. Catatan masih tersimpan.',
					response.status
				);
			}
		},

		async setPersonalizationEnabled(enabled: boolean): Promise<boolean> {
			let response: Response;
			try {
				response = await fetch(`${basePath}/personalization`, {
					method: 'PATCH',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ personalizationEnabled: enabled })
				});
			} catch {
				throw new BusinessMemoryApiError(
					'Pengaturan personalisasi belum dapat diubah karena koneksi terputus.'
				);
			}
			if (!response.ok) {
				throw new BusinessMemoryApiError(
					'Pengaturan personalisasi belum dapat diperbarui.',
					response.status
				);
			}
			const data = await readJson(response);
			if (
				!data ||
				typeof data !== 'object' ||
				typeof (data as Record<string, unknown>).personalizationEnabled !== 'boolean'
			) {
				throw new BusinessMemoryApiError(
					'Respons pengaturan personalisasi tidak valid.',
					response.status
				);
			}
			return (data as { personalizationEnabled: boolean }).personalizationEnabled;
		}
	};
}
