import type { EarlyWarningViewData } from '@/lib/contracts/alerts';
import type { DecisionSummaryData } from '$lib/contracts/decision';

/**
 * Adapter tampilan awal produksi.
 * Tidak memuat data sintetis atau profil contoh yang menyamar sebagai data pengguna.
 */
export function getInitialDecisionSummary(): DecisionSummaryData {
	return {
		state: 'empty',
		missingFieldLabel:
			'Isi saldo awal, batas aman kas, dan biaya tetap agar ARSA dapat menghitung sisa uang minggu ini.',
		missingFieldHref: '#mulai-usaha'
	};
}

/**
 * Adapter awal daftar peringatan dini produksi.
 * Mengembalikan keadaan kosong sampai sumber pemantauan nyata terhubung.
 */
export function getInitialEarlyWarnings(): EarlyWarningViewData {
	return {
		state: 'empty',
		alerts: [],
		emptyMessage:
			'Belum ada peringatan dini untuk usaha ini. Lengkapi data usaha terlebih dahulu agar ARSA dapat memantau sisa uang belanja.',
		emptyActionHref: '/',
		emptyActionLabel: 'Lengkapi data usaha'
	};
}
