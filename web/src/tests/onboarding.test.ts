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
	createEmptyProduct,
	formatIsoDateShort,
	formatPeriodRange,
	parseIsoDateUtc,
	parseOptionalOpeningCash,
	parseOptionalQuantity,
	parseOptionalRupiah,
	parseOptionalVolume,
	validateMonetaryField,
	validateOpeningCashField,
	validateOnboardingDraft,
	validateOnboardingStep,
	validateQuantityField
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
			kind: 'produk',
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
	it('menampilkan kuantitas desimal persis seperti yang dipakai untuk biaya', () => {
		const draft = fixtureToDraft(fixture.profile);
		draft.openingCash = '0';
		draft.fixedCost = '0';
		draft.reserveLimit = '1';
		draft.products = [{
			...createEmptyProduct('p-precision', 'produk'),
			name: 'Uji presisi',
			unit: 'unit',
			volume: '1',
			sellingPrice: '39',
			ingredients: [{
				id: 'b-precision', name: 'Bahan', unit: 'unit',
				quantityPerUnit: '9007199254740990.5', unitPrice: '1', supplierId: ''
			}]
		}];
		const review = buildOnboardingReview(draft);
		expect(review.canConfirm).toBe(true);
		expect(review.ingredientLinks[0].quantityPerUnitDisplay).toBe('9007199254740990.5');
		expect(review.ingredientLinks[0].totalCostForVolume).toBe(9007199254740991);
	});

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

	it('menolak volume negatif, -0, harga negatif, desimal rupiah, pembulatan diam-diam, NaN dan angka tidak aman', () => {
		for (const invalid of [
			'-1',
			'-0',
			'-100',
			'1.5',
			'1000.0',
			'1000.00000000000001',
			'1e3',
			'NaN',
			'Infinity',
			'abc',
			'9007199254740992'
		]) {
			expect(parseOptionalRupiah(invalid)).toBeNull();
			expect(parseOptionalVolume(invalid)).toBeNull();
		}
		expect(validateMonetaryField('1000.00000000000001', 'Harga')).toContain('utuh tanpa pecahan');
		expect(validateMonetaryField('-0', 'Harga')).toContain('tidak boleh negatif');
		expect(parseOptionalQuantity('-1')).toBeNull();
		expect(parseOptionalQuantity('-0')).toBeNull();
		expect(parseOptionalQuantity('abc')).toBeNull();
		expect(parseOptionalQuantity('0.25')).toBe(0.25);
		expect(parseOptionalQuantity('0.0000000000001')).toBeNull();
		expect(validateQuantityField('0.0000000000001', 'Jumlah')).toContain('12 angka');
		expect(validateQuantityField('1'.repeat(41), 'Jumlah')).toContain('batas hitung aman');
	});

	it('mengizinkan saldo awal negatif tetapi tetap menolak format dan angka tidak aman', () => {
		expect(parseOptionalOpeningCash('-1000')).toBe(-1000);
		expect(parseOptionalOpeningCash('0')).toBe(0);
		expect(parseOptionalOpeningCash('')).toBeNull();
		expect(parseOptionalOpeningCash('-1.5')).toBeNull();
		expect(parseOptionalOpeningCash('9007199254740992')).toBeNull();
		expect(parseOptionalOpeningCash('-9007199254740992')).toBeNull();
		expect(validateOpeningCashField('-1000', 'Saldo awal')).toBeNull();
		expect(validateOpeningCashField('-1.5', 'Saldo awal')).toContain('rupiah utuh');
		expect(validateOpeningCashField('9007199254740992', 'Saldo awal')).toContain(
			'batas hitung aman'
		);
	});

	it('memvalidasi tanggal kalender nyata dan membatasi periode tepat satu minggu (7 hari kalender)', () => {
		expect(parseIsoDateUtc('2026-12-07')).not.toBeNull();
		expect(parseIsoDateUtc('2024-02-29')).not.toBeNull();
		expect(parseIsoDateUtc('2026-02-29')).toBeNull();
		expect(parseIsoDateUtc('2026-02-30')).toBeNull();
		expect(parseIsoDateUtc('2026-04-31')).toBeNull();
		expect(parseIsoDateUtc('2026-13-01')).toBeNull();
		expect(formatIsoDateShort('2026-02-30')).toBe('2026-02-30');

		expect(formatPeriodRange('2026-12-07', '2026-12-13')).toBe('7–13 Des 2026');
		expect(formatPeriodRange('2026-12-07', '2026-12-07')).toBe('7 Des 2026');
		expect(formatPeriodRange('2026-12-07', '2026-12-13', 'Minggu pertama')).toBe(
			'Minggu pertama (7–13 Des 2026)'
		);
		expect(formatPeriodRange('', '')).toBe('Periode belum ditentukan');

		// Tepat satu minggu lintas bulan/tahun valid
		const crossYear = fixtureToDraft(fixture.profile);
		crossYear.periodStart = '2026-12-28';
		crossYear.periodEnd = '2027-01-03';
		expect(validateOnboardingStep('usaha-periode', crossYear)).toEqual({});

		// Kurang dari satu minggu ditolak
		const sixDays = fixtureToDraft(fixture.profile);
		sixDays.periodEnd = '2026-12-12';
		expect(validateOnboardingStep('usaha-periode', sixDays)['periodEnd']).toContain('satu minggu');

		// Lebih dari satu minggu (mis. 4 minggu) ditolak dan memblokir konfirmasi
		const fourWeeks = fixtureToDraft(fixture.profile);
		fourWeeks.periodEnd = '2027-01-03';
		expect(validateOnboardingStep('usaha-periode', fourWeeks)['periodEnd']).toContain(
			'satu minggu'
		);
		const fourWeeksReview = buildOnboardingReview(fourWeeks);
		expect(fourWeeksReview.canConfirm).toBe(false);
		expect(fourWeeksReview.projectedCash).toBeNull();

		// Tanggal selesai lebih awal ditolak
		const reversed = fixtureToDraft(fixture.profile);
		reversed.periodEnd = '2026-12-06';
		expect(validateOnboardingStep('usaha-periode', reversed)['periodEnd']).toContain(
			'lebih awal'
		);

		// Tanggal tidak valid di kalender ditolak
		const badDate = fixtureToDraft(fixture.profile);
		badDate.periodStart = '2026-02-30';
		badDate.periodEnd = '2026-03-05';
		expect(validateOnboardingStep('usaha-periode', badDate)['periodStart']).toContain(
			'tidak valid di kalender'
		);
		expect(buildOnboardingReview(badDate).canConfirm).toBe(false);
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

	it('mengizinkan layanan tanpa bahan resep sambil tetap mewajibkan bahan untuk produk', () => {
		const serviceDraft = fixtureToDraft(fixture.profile);
		serviceDraft.products = [
			{
				...createEmptyProduct('layanan-1', 'layanan'),
				name: 'Jasa Jahit',
				unit: 'sesi',
				volume: '5',
				sellingPrice: '150000',
				ingredients: []
			}
		];
		serviceDraft.suppliers = [];
		expect(validateOnboardingStep('produk-resep', serviceDraft)).toEqual({});

		const serviceReview = buildOnboardingReview(serviceDraft);
		expect(serviceReview.canConfirm).toBe(true);
		expect(serviceReview.products[0].kind).toBe('layanan');
		expect(serviceReview.products[0].costPerProduct).toBe(0);
		expect(serviceReview.products[0].totalIngredientCost).toBe(0);
		expect(serviceReview.totalRevenue).toBe(750000);
		expect(serviceReview.totalIngredientCost).toBe(0);
		expect(serviceReview.totalExpenses).toBe(100000);
		// 1.000.000 + 750.000 - 100.000 = 1.650.000
		expect(serviceReview.projectedCash).toBe(1650000);
		expect(serviceReview.reserveDelta).toBe(420000);

		// Layanan dengan bahan opsional tetap memvalidasi bahan tersebut
		serviceDraft.products[0].ingredients = [
			{
				id: 'bahan-opsional',
				name: 'Benang',
				unit: 'gulung',
				quantityPerUnit: '1',
				unitPrice: '',
				supplierId: ''
			}
		];
		expect(buildOnboardingReview(serviceDraft).canConfirm).toBe(false);

		// Produk tanpa bahan (termasuk kind yang tidak diisi) tetap ditolak
		const productWithoutIng = fixtureToDraft(fixture.profile);
		delete productWithoutIng.products[0].kind;
		productWithoutIng.products[0].ingredients = [];
		const err = validateOnboardingStep('produk-resep', productWithoutIng);
		expect(err['product.produk-nasi-campur.ingredients']).toContain('Layanan');
		expect(buildOnboardingReview(productWithoutIng).canConfirm).toBe(false);
	});

	it('menjaga presisi desimal tanpa pembulatan antara dan menjaga konsistensi total tampil', () => {
		// Kas akhir dibulatkan setelah biaya desimal dijumlahkan, bukan dari biaya yang
		// sudah dibulatkan per baris (0 + 39 - 38.5 = 0.5 -> Rp1).
		const ownerReviewDraft = fixtureToDraft(fixture.profile);
		ownerReviewDraft.openingCash = '0';
		ownerReviewDraft.reserveLimit = '1';
		ownerReviewDraft.fixedCost = '0';
		ownerReviewDraft.products = [
			{
				id: 'p-owner-review',
				kind: 'produk',
				name: 'Uji pembulatan',
				unit: 'porsi',
				volume: '1',
				sellingPrice: '39',
				ingredients: [
					{
						id: 'i-owner-review',
						name: 'Bahan',
						unit: 'unit',
						quantityPerUnit: '0.035',
						unitPrice: '1100',
						supplierId: ''
					}
				]
			}
		];
		const ownerReview = buildOnboardingReview(ownerReviewDraft);
		expect(ownerReview.totalIngredientCost).toBe(39);
		expect(ownerReview.totalExpenses).toBe(39);
		expect(ownerReview.projectedCash).toBe(1);
		expect(ownerReview.reserveDelta).toBe(0);
		expect(ownerReview.status).toBe('stabil');
		expect(ownerReview.canConfirm).toBe(true);

		// Nilai tepat setengah negatif juga menjauh dari nol: 0 - 0.345 × 1100 = -379.5 -> -380.
		ownerReviewDraft.reserveLimit = '0';
		ownerReviewDraft.products[0].sellingPrice = '0';
		ownerReviewDraft.products[0].ingredients[0].quantityPerUnit = '0.345';
		const negativeHalfReview = buildOnboardingReview(ownerReviewDraft);
		expect(negativeHalfReview.projectedCash).toBe(-380);
		expect(negativeHalfReview.status).toBe('kritis');

		// 1.005 * 100 = 100.5 exact (IEEE-754 float menghasilkan 100.49999999999999)
		const halfDraft = fixtureToDraft(fixture.profile);
		halfDraft.openingCash = '1000';
		halfDraft.reserveLimit = '800';
		halfDraft.fixedCost = '0';
		halfDraft.products = [
			{
				id: 'p-desimal',
				kind: 'produk',
				name: 'Uji Desimal',
				unit: 'unit',
				volume: '1',
				sellingPrice: '0',
				ingredients: [
					{
						id: 'b-1',
						name: 'Bahan A',
						unit: 'kg',
						quantityPerUnit: '1.005',
						unitPrice: '100',
						supplierId: ''
					}
				]
			}
		];
		const halfReview = buildOnboardingReview(halfDraft);
		expect(halfReview.canConfirm).toBe(true);
		expect(halfReview.totalIngredientCost).toBe(101);
		expect(halfReview.totalExpenses).toBe(101);
		expect(halfReview.projectedCash).toBe(900);
		expect(halfReview.baselineDelta).toBe(-100);

		// 0.145 * 100 = 14.5 exact -> 15 (float biasa menghasilkan 14)
		halfDraft.products[0].ingredients[0].quantityPerUnit = '0.145';
		expect(buildOnboardingReview(halfDraft).totalIngredientCost).toBe(15);

		// 0.1 * 3 * 10 = 3 exact tanpa artefak 3.0000000000000004
		halfDraft.products[0].volume = '10';
		halfDraft.products[0].ingredients[0].quantityPerUnit = '0.1';
		halfDraft.products[0].ingredients[0].unitPrice = '3';
		expect(buildOnboardingReview(halfDraft).totalIngredientCost).toBe(3);

		// Dua bahan 0.5 * 1 dalam satu produk = 1 (bukan 1 + 1 = 2)
		halfDraft.products[0].volume = '10';
		halfDraft.products[0].ingredients = [
			{
				id: 'b-1',
				name: 'A',
				unit: 'unit',
				quantityPerUnit: '0.5',
				unitPrice: '1',
				supplierId: ''
			},
			{
				id: 'b-2',
				name: 'B',
				unit: 'unit',
				quantityPerUnit: '0.5',
				unitPrice: '1',
				supplierId: ''
			}
		];
		expect(buildOnboardingReview(halfDraft).products[0].costPerProduct).toBe(1);
		expect(buildOnboardingReview(halfDraft).totalIngredientCost).toBe(10);

		// Dua produk masing-masing 0.4 * 1 = 0.8 exact -> dibulatkan sekali menjadi 1 (bukan 0 + 0 = 0)
		halfDraft.products = [
			{
				id: 'p-1',
				kind: 'produk',
				name: 'Satu',
				unit: 'unit',
				volume: '1',
				sellingPrice: '0',
				ingredients: [
					{
						id: 'b-1',
						name: 'A',
						unit: 'unit',
						quantityPerUnit: '0.4',
						unitPrice: '1',
						supplierId: ''
					}
				]
			},
			{
				id: 'p-2',
				kind: 'produk',
				name: 'Dua',
				unit: 'unit',
				volume: '1',
				sellingPrice: '0',
				ingredients: [
					{
						id: 'b-2',
						name: 'B',
						unit: 'unit',
						quantityPerUnit: '0.4',
						unitPrice: '1',
						supplierId: ''
					}
				]
			}
		];
		expect(buildOnboardingReview(halfDraft).totalIngredientCost).toBe(1);
	});

	it('memblokir konfirmasi saat total atau proyeksi melampaui batas integer aman', () => {
		// 1. Akumulasi totalRevenue melampaui MAX_SAFE_INTEGER dari dua produk yang masing-masing valid
		const revOverflow = fixtureToDraft(fixture.profile);
		revOverflow.openingCash = '0';
		revOverflow.reserveLimit = '0';
		revOverflow.fixedCost = '0';
		revOverflow.products = [
			{
				...createEmptyProduct('p1', 'layanan'),
				name: 'Layanan 1',
				unit: 'sesi',
				volume: '1',
				sellingPrice: '6000000000000000'
			},
			{
				...createEmptyProduct('p2', 'layanan'),
				name: 'Layanan 2',
				unit: 'sesi',
				volume: '1',
				sellingPrice: '6000000000000000'
			}
		];
		const revReview = buildOnboardingReview(revOverflow);
		expect(revReview.totalRevenue).toBeNull();
		expect(revReview.projectedCash).toBeNull();
		expect(revReview.status).toBe('belum-lengkap');
		expect(revReview.canConfirm).toBe(false);
		expect(revReview.blockingIssues.some((i) => i.message.includes('batas hitung aman'))).toBe(true);

		// 2. Akumulasi totalIngredientCost melampaui MAX_SAFE_INTEGER
		const costOverflow = fixtureToDraft(fixture.profile);
		costOverflow.openingCash = '0';
		costOverflow.reserveLimit = '0';
		costOverflow.fixedCost = '0';
		costOverflow.products = [
			{
				id: 'p1',
				kind: 'produk',
				name: 'P1',
				unit: 'unit',
				volume: '1',
				sellingPrice: '0',
				ingredients: [
					{
						id: 'i1',
						name: 'B1',
						unit: 'unit',
						quantityPerUnit: '1',
						unitPrice: '6000000000000000',
						supplierId: ''
					}
				]
			},
			{
				id: 'p2',
				kind: 'produk',
				name: 'P2',
				unit: 'unit',
				volume: '1',
				sellingPrice: '0',
				ingredients: [
					{
						id: 'i2',
						name: 'B2',
						unit: 'unit',
						quantityPerUnit: '1',
						unitPrice: '6000000000000000',
						supplierId: ''
					}
				]
			}
		];
		const costReview = buildOnboardingReview(costOverflow);
		expect(costReview.totalIngredientCost).toBeNull();
		expect(costReview.totalExpenses).toBeNull();
		expect(costReview.projectedCash).toBeNull();
		expect(costReview.canConfirm).toBe(false);

		// 3. totalExpenses (ingredientCost + fixedCost) melampaui MAX_SAFE_INTEGER
		const expOverflow = fixtureToDraft(fixture.profile);
		expOverflow.openingCash = '0';
		expOverflow.reserveLimit = '0';
		expOverflow.fixedCost = '6000000000000000';
		expOverflow.products = [costOverflow.products[0]];
		const expReview = buildOnboardingReview(expOverflow);
		expect(expReview.totalIngredientCost).toBe(6000000000000000);
		expect(expReview.totalExpenses).toBeNull();
		expect(expReview.projectedCash).toBeNull();
		expect(expReview.canConfirm).toBe(false);

		// 4. projectedCash melampaui MAX_SAFE_INTEGER
		const cashOverflow = fixtureToDraft(fixture.profile);
		cashOverflow.openingCash = '6000000000000000';
		cashOverflow.reserveLimit = '0';
		cashOverflow.fixedCost = '0';
		cashOverflow.products = [revOverflow.products[0]];
		const cashReview = buildOnboardingReview(cashOverflow);
		expect(cashReview.projectedCash).toBeNull();
		expect(cashReview.canConfirm).toBe(false);

		// 5. reserveDelta melampaui MIN_SAFE_INTEGER meski projectedCash aman
		const deltaOverflow = fixtureToDraft(fixture.profile);
		deltaOverflow.openingCash = '0';
		deltaOverflow.reserveLimit = '6000000000000000';
		deltaOverflow.fixedCost = '6000000000000000';
		deltaOverflow.products = [
			{
				...createEmptyProduct('p1', 'layanan'),
				name: 'Tutup',
				unit: 'sesi',
				volume: '0',
				sellingPrice: '0'
			}
		];
		const deltaReview = buildOnboardingReview(deltaOverflow);
		expect(deltaReview.projectedCash).toBeNull();
		expect(deltaReview.reserveDelta).toBeNull();
		expect(deltaReview.canConfirm).toBe(false);

		// 6. Biaya bahan per satuan melampaui MAX_SAFE_INTEGER walau volume = 0
		const rowOverflow = fixtureToDraft(fixture.profile);
		rowOverflow.openingCash = '0';
		rowOverflow.reserveLimit = '0';
		rowOverflow.fixedCost = '0';
		rowOverflow.products = [
			{
				id: 'p-row',
				kind: 'produk',
				name: 'P',
				unit: 'unit',
				volume: '0',
				sellingPrice: '0',
				ingredients: [
					{
						id: 'i-row',
						name: 'B',
						unit: 'unit',
						quantityPerUnit: '2',
						unitPrice: '9007199254740991',
						supplierId: ''
					}
				]
			}
		];
		const rowReview = buildOnboardingReview(rowOverflow);
		expect(rowReview.ingredientLinks[0].costPerProduct).toBeNull();
		expect(rowReview.projectedCash).toBeNull();
		expect(rowReview.canConfirm).toBe(false);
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
		expect(review.blockingIssues[0].fieldKey).toBe('fixedCost');
	});

	it('mempertahankan saldo awal negatif dalam tinjauan dan kalkulasi', () => {
		const draft = fixtureToDraft(fixture.profile);
		draft.openingCash = '-1000';

		const stepErrors = validateOnboardingStep('kas-batas', draft);
		expect(stepErrors['openingCash']).toBeUndefined();

		const review = buildOnboardingReview(draft);
		expect(review.openingCash).toBe(-1000);
		expect(review.projectedCash).toBe(299000);
		expect(review.canConfirm).toBe(true);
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
		expect(html).toContain('7 hari kalender');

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
