import type {
	RecoveryAssistantPayload,
	RecoveryChatAdapter,
	RecoveryChatResult,
	SendRecoveryMessageInput
} from '$lib/contracts/recovery-chat';
import { sanitizeAssistantPayload } from '$lib/utils/recovery-chat';

/**
 * Adapter produksi untuk percakapan asisten pemulihan.
 * Tidak menyimpan data contoh atau jawaban buatan.
 */
export function createHttpRecoveryChatAdapter(
	endpoint = '/api/v1/recovery/messages'
): RecoveryChatAdapter {
	return {
		async sendMessage(input: SendRecoveryMessageInput): Promise<RecoveryChatResult> {
			try {
				const response = await fetch(endpoint, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json'
					},
					body: JSON.stringify({
						business_id: input.businessId,
						message: input.message
					}),
					signal: input.signal
				});

				if (response.status === 503 || response.status === 502 || response.status === 404) {
					return {
						ok: false,
						unavailable: true,
						errorMessage:
							'Layanan asisten belum tersedia saat ini. Teks Anda tetap aman dan Anda dapat menghitung secara manual.'
					};
				}

				if (!response.ok) {
					return {
						ok: false,
						errorMessage:
							'Permintaan belum dapat diproses. Pertahankan pertanyaan Anda lalu coba kirim ulang atau gunakan perbandingan manual.'
					};
				}

				const raw = (await response.json()) as unknown;
				const payload = sanitizeAssistantPayload(raw as RecoveryAssistantPayload, input.businessId);
				if (!payload) {
					return {
						ok: false,
						errorMessage:
							'Jawaban yang diterima tidak lengkap. Gunakan perbandingan manual agar angka tetap akurat.'
					};
				}

				return {
					ok: true,
					payload
				};
			} catch (error) {
				if (error instanceof DOMException && error.name === 'AbortError') {
					throw error;
				}
				return {
					ok: false,
					unavailable: true,
					errorMessage:
						'Koneksi ke asisten terputus. Pertanyaan Anda tetap tersimpan di kolom pesan.'
				};
			}
		}
	};
}
