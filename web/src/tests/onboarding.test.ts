import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getInitialOnboardingDraft } from '$lib/adapters/runtime';
import { OnboardingWizard } from '$lib/components/OnboardingWizard';
import type { OnboardingDraft } from '$lib/contracts/onboarding';
import {
	buildOnboardingReview,
	formatPeriodRange,
	parseOptionalQuantity,
	parseOptionalRupiah,
	parseOptionalVolume,
	validateOnboardingDraft,
	validateOnboardingStep
} from '$lib/utils/onboarding';

interface FixtureProfile {
	profile: {
		businessName: string;
		businessType: string;
		periodLabel: string;
		periodStart: string;
		periodEnd: string;
		paymentBasis: 'tunai';
		openingCash: number;
		reserveLimit: number;
		fixedCost: number;
		products: Array<{
			id: string;
			name: string;
			unit: string;
			volume: number;
			sellingPrice: number;
			ingredients: Array<{
				id: string;
				name: string;
				unit: string;
				quantityPerUnit: number;
				unitPrice: number;
				supplierId: string;
			}>;
		}>;
		suppliers: Array<{
			id: string;
			name: string;
			location: string;
			contactNote: string;
		}>;
	};
	expected: {
		penerimaan: number;
		biayaBahan: number;
		biayaTetap: number;
		totalPengeluaran: number;
		kasAkhir: number;
		selisihCadangan: number;
		selisihAcuan: number;
		status: 'stabil' | 'waspada' | 'kritis' | 'belum-lengkap';
		statusLabel: string;
	};
}

const fixturePath = path.resolve(process.cwd(), '../tests/fixtures/a-01/onboarding.json');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as FixtureProfile;

function fixtureToDraft(source: FixtureProfile['profile']): OnboardingDraft {
	return {
		businessName: source.businessName,
		businessType: source.businessType,
		periodLabel: source.periodLabel,
		periodStart: source.periodStart,
		periodEnd: source.periodEnd,
		paymentBasis: source.paymentBasis,
		openingCash: String(source.openingCash),
		reserveLimit: String(source.reserveLimit),
		fixedCost: String(source.fixedCost),
		products: source.products.map((product) => ({
			id: product.id,
			name: product.name,
			unit: product.unit,
			volume: String(product.volume),
			sellingPrice: String(product.sellingPrice),
			ingredients: product.ingredients.map((ing) => ({
				id: ing.id,
				name: ing.name,
				unit: ing.unit,
				quantityPerUnit: String(ing.quantityPerUnit),
				unitPrice: String(ing.unitPrice),
				supplierId: ing.supplierId
			}))
		})),
		suppliers: source.suppliers.map((sup) => ({ ...sup }))
	};
}

describe('Parsing dan validasi onboarding (A-01)', () => {
	it('mempertahankan kolom kosong sebagai null, bukan 0', () => {
		expect(parseOptionalRupiah('')).toBeNull();
		expect(parseOptionalRupiah('   ')).toBeNull();
		expect(parseOptionalVolume('')).toBeNull();
		expect(parseOptionalQuantity('')).toBeNull();

		// Nilai nol eksplisit tetap terbaca sebagai 0 untuk biaya/volume
		expect(parseOptionalRupiah('0')).toBe(0);
		expect(parseOptionalVolume('0')).toBe(0);
		// Jumlah pemakaian bahan harus > 0
		expect(parseOptionalQuantity('0')).toBeNull();
	});

	it('menolak volume negatif, harga negatif, desimal rupiah, NaN dan angka tidak aman', () => {
		for (const invalid of ['-1', '-100', '1.5', 'NaN', 'Infinity', 'abc', '9007199254740992']) {
			expect(parseOptionalRupiah(invalid)).toBeNull();
			expect(parseOptionalVolume(invalid)).toBeNull();
		}
		expect(parseOptionalQuantity('-1')).toBeNull();
		expect(parseOptionalQuantity('abc')).toBeNull();
		expect(parseOptionalQuantity('0.25')).toBe(0.25);
	});

	it('memformat rentang periode dalam bahasa Indonesia', () => {
		expect(formatPeriodRange('2026-12-07', '2026-12-13')).toBe('7–13 Des 2026');
		expect(formatPeriodRange('2026-12-07', '2026-12-13', 'Minggu pertama')).toBe(
			'Minggu pertama (7–13 Des 2026)'
		);
		expect(formatPeriodRange('', '')).toBe('Periode belum ditentukan');
	});
});

describe('Adapter produksi kosong getInitialOnboardingDraft', () => {
	it('mengembalikan draf kosong tanpa data sintetis dan tidak bisa dikonfirmasi', () => {
		const emptyDraft = getInitialOnboardingDraft();
		expect(emptyDraft.businessName).toBe('');
		expect(emptyDraft.openingCash).toBe('');
		expect(emptyDraft.reserveLimit).toBe('');
		expect(emptyDraft.fixedCost).toBe('');
		expect(emptyDraft.products).toHaveLength(0);
		expect(emptyDraft.suppliers).toHaveLength(0);

		const review = buildOnboardingReview(emptyDraft);
		expect(review.openingCash).toBeNull();
		expect(review.reserveLimit).toBeNull();
		expect(review.fixedCost).toBeNull();
		expect(review.projectedCash).toBeNull();
		expect(review.status).toBe('belum-lengkap');
		expect(review.canConfirm).toBe(false);
	});
});

describe('Skenario fixture Warung Nasi Sintetis (A-01)', () => {
	it('menghitung arus kas, saldo, periode, dan tautan bahan ke produk secara akurat', () => {
		const draft = fixtureToDraft(fixture.profile);
		const validation = validateOnboardingDraft(draft);
		expect(validation.isValid).toBe(true);

		const review = buildOnboardingReview(draft);
		expect(review.canConfirm).toBe(true);
		expect(review.openingCash).toBe(1000000);
		expect(review.reserveLimit).toBe(1230000);
		expect(review.fixedCost).toBe(100000);
		expect(review.totalRevenue).toBe(fixture.expected.penerimaan);
		expect(review.totalIngredientCost).toBe(fixture.expected.biayaBahan);
		expect(review.totalExpenses).toBe(fixture.expected.totalPengeluaran);
		expect(review.projectedCash).toBe(fixture.expected.kasAkhir);
		expect(review.reserveDelta).toBe(fixture.expected.selisihCadangan);
		expect(review.baselineDelta).toBe(fixture.expected.selisihAcuan);
		expect(review.status).toBe(fixture.expected.status);
		expect(review.statusLabel).toBe(fixture.expected.statusLabel);
		expect(review.periodDisplay).toContain('7–13 Des 2026');

		expect(review.ingredientLinks).toHaveLength(1);
		const link = review.ingredientLinks[0];
		expect(link.ingredientName).toBe('Beras dan lauk');
		expect(link.productName).toBe('Nasi Campur');
		expect(link.supplierName).toBe('Pasar Induk Sintetis');
		expect(link.costPerProduct).toBe(6000);
		expect(link.totalCostForVolume).toBe(600000);
		expect(link.hasPrice).toBe(true);
		expect(link.hasSupplier).toBe(true);
	});

	it('mempertahankan biaya tetap kosong sebagai null dan memblokir konfirmasi', () => {
		const draft = fixtureToDraft(fixture.profile);
		draft.fixedCost = '';

		const stepErrors = validateOnboardingStep('kas-batas', draft);
		expect(stepErrors['fixedCost']).toContain('belum diisi');
		expect(stepErrors['fixedCost']).toContain('tidak dianggap nol');

		const review = buildOnboardingReview(draft);
		expect(review.fixedCost).toBeNull();
		expect(review.totalExpenses).toBeNull();
		expect(review.projectedCash).toBeNull();
		expect(review.status).toBe('belum-lengkap');
		expect(review.canConfirm).toBe(false);
	});

	it('menangani harga bahan yang dihapus tanpa mengubahnya menjadi Rp0', () => {
		const draft = fixtureToDraft(fixture.profile);
		draft.products[0].ingredients[0].unitPrice = '';

		const stepErrors = validateOnboardingStep('produk-resep', draft);
		expect(stepErrors['ingredient.bahan-utama.unitPrice']).toContain('belum diisi');

		const review = buildOnboardingReview(draft);
		expect(review.ingredientLinks[0].unitPrice).toBeNull();
		expect(review.ingredientLinks[0].costPerProduct).toBeNull();
		expect(review.ingredientLinks[0].totalCostForVolume).toBeNull();
		expect(review.projectedCash).toBeNull();
		expect(review.canConfirm).toBe(false);
	});

	it('menolak volume negatif sambil mempertahankan seluruh isian lain', () => {
		const draft = fixtureToDraft(fixture.profile);
		draft.products[0].volume = '-1';

		const stepErrors = validateOnboardingStep('produk-resep', draft);
		expect(stepErrors['product.produk-nasi-campur.volume']).toContain('tidak boleh negatif');

		const review = buildOnboardingReview(draft);
		expect(review.products[0].volume).toBeNull();
		expect(review.projectedCash).toBeNull();
		expect(review.canConfirm).toBe(false);
		expect(review.openingCash).toBe(1000000);
		expect(review.ingredientLinks[0].unitPrice).toBe(6000);
		expect(review.ingredientLinks[0].supplierName).toBe('Pasar Induk Sintetis');
	});

	it('mengizinkan volume 0 untuk skenario usaha tutup sesuai PLD', () => {
		const draft = fixtureToDraft(fixture.profile);
		draft.products[0].volume = '0';

		const review = buildOnboardingReview(draft);
		expect(review.canConfirm).toBe(true);
		expect(review.totalRevenue).toBe(0);
		expect(review.totalIngredientCost).toBe(0);
		expect(review.projectedCash).toBe(900000);
		expect(review.status).toBe('kritis');
	});

	it('memulihkan kalkulasi setelah harga bahan dan volume diperbaiki', () => {
		const draft = fixtureToDraft(fixture.profile);
		draft.products[0].ingredients[0].unitPrice = '';
		draft.products[0].volume = '-5';
		expect(buildOnboardingReview(draft).canConfirm).toBe(false);

		draft.products[0].ingredients[0].unitPrice = '6000';
		draft.products[0].volume = '100';
		const recovered = buildOnboardingReview(draft);
		expect(recovered.canConfirm).toBe(true);
		expect(recovered.projectedCash).toBe(1300000);
		expect(recovered.reserveDelta).toBe(70000);
	});
});

describe('SSR OnboardingWizard (produksi bersih)', () => {
	it('merender halaman awal kosong tanpa data sintetis, placeholder, atau tombol uji', () => {
		const html = renderToStaticMarkup(
			createElement(OnboardingWizard, { initialDraft: getInitialOnboardingDraft() })
		);
		expect(html).toContain('Usaha &amp; Periode');
		expect(html).toContain('Kas &amp; Batas Aman');
		expect(html).toContain('Produk &amp; Bahan');
		expect(html).toContain('Pemasok');
		expect(html).toContain('Tinjauan Draf');
		expect(html).toContain('role="status"');
		expect(html).toContain('aria-live="polite"');

		const lower = html.toLowerCase();
		expect(lower).not.toContain('warung nasi sintetis');
		expect(lower).not.toContain('nasi campur');
		expect(lower).not.toContain('pasar induk');
		expect(lower).not.toContain('lorem ipsum');
		expect(lower).not.toContain('placeholder=');
		expect(lower).not.toContain('tombol uji');
		expect(lower).not.toContain('debug');
		expect(lower).not.toContain('mock');
	});
});
