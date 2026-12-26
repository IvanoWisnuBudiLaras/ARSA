import type { EvaluationAdapter } from '@/lib/contracts/evaluation';

/**
 * Adapter produksi menunggu layanan rencana dan hasil usaha.
 * Tidak mengisi layar dengan fixture atau menyatakan penyimpanan berhasil.
 */
export const evaluationAdapter: EvaluationAdapter = {
	async getContext() {
		return null;
	},
	async saveOutcome() {
		throw new Error('Penyimpanan hasil evaluasi belum tersedia. Draf Anda tetap aman.');
	}
};
