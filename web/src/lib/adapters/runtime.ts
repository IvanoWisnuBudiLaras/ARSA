import type { DecisionSummaryData } from '$lib/contracts/decision';
import type { OnboardingDraft } from '$lib/contracts/onboarding';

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
 * Adapter draf onboarding awal produksi.
 * Seluruh isian dibiarkan kosong agar tidak ada angka contoh pada akun pemilik usaha.
 */
export function getInitialOnboardingDraft(): OnboardingDraft {
	return {
		businessName: '',
		businessType: '',
		periodLabel: '',
		periodStart: '',
		periodEnd: '',
		paymentBasis: 'tunai',
		openingCash: '',
		reserveLimit: '',
		fixedCost: '',
		products: [],
		suppliers: []
	};
}
