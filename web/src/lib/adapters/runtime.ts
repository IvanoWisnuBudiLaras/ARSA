import type { DecisionSummaryData } from '$lib/contracts/decision';

/**
 * Adapter tampilan awal produksi.
 * Tidak memuat data sintetis atau profil contoh yang menyamar sebagai data pengguna.
 */
export function getInitialDecisionSummary(): DecisionSummaryData {
	return {
		state: 'empty',
		missingFieldLabel:
			'Isi saldo awal, biaya tetap, dan harga bahan agar ARSA dapat menghitung sisa uang minggu ini.',
		missingFieldHref: '#mulai-usaha'
	};
}
