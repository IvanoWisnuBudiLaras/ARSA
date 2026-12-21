import type {
	IngredientProductLink,
	OnboardingDraft,
	OnboardingFieldErrors,
	OnboardingIngredientDraft,
	OnboardingProductDraft,
	OnboardingReviewSummary,
	OnboardingStepId,
	OnboardingStepMeta,
	OnboardingSupplierDraft,
	OnboardingValidationResult,
	ProductReviewItem
} from '$lib/contracts/onboarding';
import {
	computeDecisionStatus,
	STATUS_LABELS,
	roundHalfAwayFromZero
} from './format';

export const ONBOARDING_STEPS: OnboardingStepMeta[] = [
	{
		id: 'usaha-periode',
		number: 1,
		label: 'Usaha & Periode',
		shortLabel: 'Usaha',
		description: 'Catat nama usaha dan rentang minggu yang ingin diperiksa.'
	},
	{
		id: 'kas-batas',
		number: 2,
		label: 'Kas & Batas Aman',
		shortLabel: 'Kas',
		description: 'Masukkan saldo awal, batas aman kas, dan biaya tetap. Kolom kosong tidak dianggap nol.'
	},
	{
		id: 'produk-resep',
		number: 3,
		label: 'Produk & Bahan',
		shortLabel: 'Produk',
		description: 'Hubungkan produk yang dijual dengan jumlah, harga jual, dan bahan per satuan.'
	},
	{
		id: 'pemasok',
		number: 4,
		label: 'Pemasok',
		shortLabel: 'Pemasok',
		description: 'Catat pemasok utama dan tandai bahan yang dibeli dari masing-masing pemasok.'
	},
	{
		id: 'tinjauan',
		number: 5,
		label: 'Tinjauan Draf',
		shortLabel: 'Tinjauan',
		description: 'Periksa kembali saldo, periode, dan keterkaitan bahan ke produk sebelum mengonfirmasi draf.'
	}
];

const MONTHS_ID = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'Mei',
	'Jun',
	'Jul',
	'Agu',
	'Sep',
	'Okt',
	'Nov',
	'Des'
];

export function isBlank(raw: string): boolean {
	return raw.trim() === '';
}

/**
 * Membaca nominal rupiah bulat non-negatif.
 * String kosong selalu dikembalikan sebagai null (bukan 0).
 */
export function parseOptionalRupiah(raw: string): number | null {
	const trimmed = raw.trim();
	if (trimmed === '') return null;
	if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null;
	const parsed = Number(trimmed);
	if (!Number.isFinite(parsed) || !Number.isSafeInteger(parsed) || parsed < 0) return null;
	return parsed;
}

/**
 * Membaca volume penjualan bulat non-negatif.
 * Nol diperbolehkan untuk skenario usaha tutup seminggu sesuai docs/PLD.md.
 * Nilai negatif, desimal, atau kosong ditolak/dikembalikan sebagai null.
 */
export function parseOptionalVolume(raw: string): number | null {
	return parseOptionalRupiah(raw);
}

/**
 * Membaca jumlah pemakaian bahan per satuan produk (harus lebih dari nol).
 * Mendukung angka desimal positif seperti 0.25 kg.
 */
export function parseOptionalQuantity(raw: string): number | null {
	const trimmed = raw.trim();
	if (trimmed === '') return null;
	if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null;
	const parsed = Number(trimmed);
	if (!Number.isFinite(parsed) || parsed <= 0) return null;
	return parsed;
}

function validateNonNegativeIntegerText(
	raw: string,
	label: string,
	unitDescription: string
): string | null {
	const trimmed = raw.trim();
	if (trimmed === '') {
		return `${label} belum diisi. Kolom kosong tidak dianggap nol.`;
	}
	if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
		return `${label} harus berupa angka yang valid tanpa titik pemisah ribuan atau huruf.`;
	}
	const parsed = Number(trimmed);
	if (!Number.isFinite(parsed)) {
		return `${label} harus berupa angka yang valid.`;
	}
	if (parsed < 0) {
		return `${label} tidak boleh negatif. Masukkan angka mulai dari 0.`;
	}
	if (!Number.isInteger(parsed)) {
		return `${label} harus berupa ${unitDescription} utuh tanpa pecahan.`;
	}
	if (!Number.isSafeInteger(parsed)) {
		return `${label} melebihi batas hitung aman. Periksa kembali angka Anda.`;
	}
	return null;
}

export function validateMonetaryField(raw: string, label: string): string | null {
	return validateNonNegativeIntegerText(raw, label, 'rupiah');
}

export function validateVolumeField(raw: string, label: string): string | null {
	return validateNonNegativeIntegerText(raw, label, 'jumlah');
}

export function validateQuantityField(raw: string, label: string): string | null {
	const trimmed = raw.trim();
	if (trimmed === '') {
		return `${label} belum diisi. Kolom kosong tidak dianggap nol.`;
	}
	if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
		return `${label} harus berupa angka yang valid.`;
	}
	const parsed = Number(trimmed);
	if (!Number.isFinite(parsed)) {
		return `${label} harus berupa angka yang valid.`;
	}
	if (parsed <= 0) {
		return `${label} harus lebih besar dari nol.`;
	}
	return null;
}

export function formatIsoDateShort(isoDate: string): string {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
	if (!match) return isoDate.trim();
	const year = Number(match[1]);
	const monthIndex = Number(match[2]) - 1;
	const day = Number(match[3]);
	const monthLabel = MONTHS_ID[monthIndex];
	if (!monthLabel || day < 1 || day > 31) return isoDate.trim();
	return `${day} ${monthLabel} ${year}`;
}

export function formatPeriodRange(start: string, end: string, label?: string): string {
	const s = start.trim();
	const e = end.trim();
	const lbl = label?.trim() ?? '';

	if (s && e) {
		const sm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
		const em = /^(\d{4})-(\d{2})-(\d{2})$/.exec(e);
		let rangeText: string;
		if (sm && em && sm[1] === em[1] && sm[2] === em[2]) {
			const monthLabel = MONTHS_ID[Number(sm[2]) - 1] ?? sm[2];
			rangeText = `${Number(sm[3])}–${Number(em[3])} ${monthLabel} ${sm[1]}`;
		} else {
			rangeText = `${formatIsoDateShort(s)} – ${formatIsoDateShort(e)}`;
		}
		return lbl ? `${lbl} (${rangeText})` : rangeText;
	}
	if (lbl) return lbl;
	if (s) return `Mulai ${formatIsoDateShort(s)}`;
	if (e) return `Sampai ${formatIsoDateShort(e)}`;
	return 'Periode belum ditentukan';
}

export function createEmptyProduct(id: string): OnboardingProductDraft {
	return {
		id,
		name: '',
		unit: '',
		volume: '',
		sellingPrice: '',
		ingredients: []
	};
}

export function createEmptyIngredient(id: string): OnboardingIngredientDraft {
	return {
		id,
		name: '',
		unit: '',
		quantityPerUnit: '',
		unitPrice: '',
		supplierId: ''
	};
}

export function createEmptySupplier(id: string): OnboardingSupplierDraft {
	return {
		id,
		name: '',
		location: '',
		contactNote: ''
	};
}

export function validateOnboardingStep(
	step: OnboardingStepId,
	draft: OnboardingDraft
): OnboardingFieldErrors {
	const errors: OnboardingFieldErrors = {};

	if (step === 'usaha-periode') {
		if (isBlank(draft.businessName)) {
			errors['businessName'] = 'Nama usaha wajib diisi.';
		}
		if (isBlank(draft.periodStart)) {
			errors['periodStart'] = 'Tanggal mulai periode wajib diisi.';
		}
		if (isBlank(draft.periodEnd)) {
			errors['periodEnd'] = 'Tanggal selesai periode wajib diisi.';
		}
		if (!isBlank(draft.periodStart) && !isBlank(draft.periodEnd)) {
			if (draft.periodEnd < draft.periodStart) {
				errors['periodEnd'] = 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.';
			}
		}
		return errors;
	}

	if (step === 'kas-batas') {
		const openingError = validateMonetaryField(draft.openingCash, 'Saldo awal');
		if (openingError) errors['openingCash'] = openingError;

		const reserveError = validateMonetaryField(draft.reserveLimit, 'Batas aman kas');
		if (reserveError) errors['reserveLimit'] = reserveError;

		const fixedError = validateMonetaryField(draft.fixedCost, 'Biaya tetap minggu ini');
		if (fixedError) errors['fixedCost'] = fixedError;

		return errors;
	}

	if (step === 'produk-resep') {
		if (draft.products.length === 0) {
			errors['products'] = 'Tambahkan minimal satu produk atau layanan.';
			return errors;
		}
		for (let i = 0; i < draft.products.length; i++) {
			const product = draft.products[i];
			const pLabel = product.name.trim() || `Produk ${i + 1}`;
			const pPrefix = `product.${product.id}`;

			if (isBlank(product.name)) {
				errors[`${pPrefix}.name`] = `Nama produk ${i + 1} wajib diisi.`;
			}
			if (isBlank(product.unit)) {
				errors[`${pPrefix}.unit`] = `Satuan ${pLabel} wajib diisi.`;
			}
			const volError = validateVolumeField(product.volume, `Volume terjual ${pLabel}`);
			if (volError) errors[`${pPrefix}.volume`] = volError;

			const priceError = validateMonetaryField(product.sellingPrice, `Harga jual ${pLabel}`);
			if (priceError) errors[`${pPrefix}.sellingPrice`] = priceError;

			if (product.ingredients.length === 0) {
				errors[`${pPrefix}.ingredients`] =
					`Tambahkan minimal satu bahan untuk ${pLabel} agar biaya per satuan dapat ditelusuri.`;
			}

			for (let j = 0; j < product.ingredients.length; j++) {
				const ing = product.ingredients[j];
				const iLabel = ing.name.trim() || `Bahan ${j + 1} (${pLabel})`;
				const iPrefix = `ingredient.${ing.id}`;

				if (isBlank(ing.name)) {
					errors[`${iPrefix}.name`] = `Nama bahan ${j + 1} pada ${pLabel} wajib diisi.`;
				}
				if (isBlank(ing.unit)) {
					errors[`${iPrefix}.unit`] = `Satuan ${iLabel} wajib diisi.`;
				}
				const qtyError = validateQuantityField(
					ing.quantityPerUnit,
					`Jumlah pakai ${iLabel}`
				);
				if (qtyError) errors[`${iPrefix}.quantityPerUnit`] = qtyError;

				const ingPriceError = validateMonetaryField(ing.unitPrice, `Harga ${iLabel}`);
				if (ingPriceError) errors[`${iPrefix}.unitPrice`] = ingPriceError;
			}
		}
		return errors;
	}

	if (step === 'pemasok') {
		for (let i = 0; i < draft.suppliers.length; i++) {
			const supplier = draft.suppliers[i];
			if (isBlank(supplier.name)) {
				errors[`supplier.${supplier.id}.name`] = `Nama pemasok ${i + 1} wajib diisi.`;
			}
		}
		return errors;
	}

	return errors;
}

export function validateOnboardingDraft(draft: OnboardingDraft): OnboardingValidationResult {
	const stepErrors: OnboardingValidationResult['stepErrors'] = {
		'usaha-periode': validateOnboardingStep('usaha-periode', draft),
		'kas-batas': validateOnboardingStep('kas-batas', draft),
		'produk-resep': validateOnboardingStep('produk-resep', draft),
		pemasok: validateOnboardingStep('pemasok', draft)
	};

	const errors: OnboardingFieldErrors = {
		...stepErrors['usaha-periode'],
		...stepErrors['kas-batas'],
		...stepErrors['produk-resep'],
		...stepErrors['pemasok']
	};
	const messages = Object.values(errors);

	return {
		isValid: messages.length === 0,
		errors,
		messages,
		stepErrors
	};
}

export function buildOnboardingReview(draft: OnboardingDraft): OnboardingReviewSummary {
	const validation = validateOnboardingDraft(draft);
	const openingCash = parseOptionalRupiah(draft.openingCash);
	const reserveLimit = parseOptionalRupiah(draft.reserveLimit);
	const fixedCost = parseOptionalRupiah(draft.fixedCost);

	const supplierMap = new Map(draft.suppliers.map((s) => [s.id, s]));

	const blockingIssues: OnboardingReviewSummary['blockingIssues'] = [];
	const stepOrder: Array<Exclude<OnboardingStepId, 'tinjauan'>> = [
		'usaha-periode',
		'kas-batas',
		'produk-resep',
		'pemasok'
	];
	for (const step of stepOrder) {
		for (const message of Object.values(validation.stepErrors[step])) {
			blockingIssues.push({ step, message });
		}
	}

	const products: ProductReviewItem[] = [];
	const ingredientLinks: IngredientProductLink[] = [];
	const advisories: string[] = [];

	let allProductsRevenueValid = draft.products.length > 0;
	let allProductsCostValid = draft.products.length > 0;
	let revenueSum = 0;
	let ingredientCostSum = 0;

	for (let i = 0; i < draft.products.length; i++) {
		const product = draft.products[i];
		const productName = product.name.trim() || `Produk ${i + 1}`;
		const productUnit = product.unit.trim() || 'satuan';
		const volume = parseOptionalVolume(product.volume);
		const sellingPrice = parseOptionalRupiah(product.sellingPrice);

		let revenue: number | null = null;
		if (volume !== null && sellingPrice !== null) {
			const rawRev = volume * sellingPrice;
			revenue = Number.isSafeInteger(rawRev) ? rawRev : null;
		}
		if (revenue === null) {
			allProductsRevenueValid = false;
		} else {
			revenueSum += revenue;
		}

		let costPerProductRaw = 0;
		let allIngredientsComplete = product.ingredients.length > 0;

		for (let j = 0; j < product.ingredients.length; j++) {
			const ing = product.ingredients[j];
			const qty = parseOptionalQuantity(ing.quantityPerUnit);
			const unitPrice = parseOptionalRupiah(ing.unitPrice);
			const supplier = ing.supplierId ? supplierMap.get(ing.supplierId) : undefined;

			let costPerProduct: number | null = null;
			if (qty !== null && unitPrice !== null) {
				const rawCost = qty * unitPrice;
				costPerProduct = Number.isFinite(rawCost) ? rawCost : null;
			}
			if (costPerProduct === null) {
				allIngredientsComplete = false;
			} else {
				costPerProductRaw += costPerProduct;
			}

			let totalCostForVolume: number | null = null;
			if (costPerProduct !== null && volume !== null) {
				const rawTotal = costPerProduct * volume;
				totalCostForVolume = Number.isFinite(rawTotal) ? rawTotal : null;
			}

			ingredientLinks.push({
				ingredientId: ing.id,
				ingredientName: ing.name.trim() || `Bahan ${j + 1}`,
				productId: product.id,
				productName,
				productUnit,
				productVolume: volume,
				supplierId: supplier ? supplier.id : '',
				supplierName: supplier ? supplier.name.trim() || null : null,
				quantityPerUnit: qty,
				unit: ing.unit.trim() || 'satuan',
				unitPrice,
				costPerProduct:
					costPerProduct !== null ? roundHalfAwayFromZero(costPerProduct) : null,
				totalCostForVolume:
					totalCostForVolume !== null ? roundHalfAwayFromZero(totalCostForVolume) : null,
				hasPrice: unitPrice !== null,
				hasSupplier: Boolean(supplier && supplier.name.trim())
			});

			if (!supplier || isBlank(supplier.name)) {
				const ingDisplay = ing.name.trim() || `Bahan ${j + 1}`;
				advisories.push(
					`${ingDisplay} pada ${productName} belum terhubung ke pemasok.`
				);
			}
		}

		let totalIngredientCost: number | null = null;
		if (allIngredientsComplete && volume !== null) {
			const rawTotal = costPerProductRaw * volume;
			totalIngredientCost = Number.isFinite(rawTotal) ? rawTotal : null;
		}
		if (totalIngredientCost === null) {
			allProductsCostValid = false;
		} else {
			ingredientCostSum += totalIngredientCost;
		}

		products.push({
			productId: product.id,
			name: productName,
			unit: productUnit,
			volume,
			sellingPrice,
			revenue,
			costPerProduct: allIngredientsComplete ? roundHalfAwayFromZero(costPerProductRaw) : null,
			totalIngredientCost:
				totalIngredientCost !== null ? roundHalfAwayFromZero(totalIngredientCost) : null,
			ingredientCount: product.ingredients.length
		});
	}

	const canComputeCash =
		validation.isValid &&
		openingCash !== null &&
		reserveLimit !== null &&
		fixedCost !== null &&
		allProductsRevenueValid &&
		allProductsCostValid;

	if (!canComputeCash) {
		const headline =
			blockingIssues.length > 0
				? 'Draf belum lengkap atau ada angka yang perlu diperbaiki'
				: 'Lengkapi data usaha untuk melihat perkiraan sisa uang';
		return {
			periodDisplay: formatPeriodRange(draft.periodStart, draft.periodEnd, draft.periodLabel),
			openingCash,
			reserveLimit,
			fixedCost,
			totalRevenue: allProductsRevenueValid ? roundHalfAwayFromZero(revenueSum) : null,
			totalIngredientCost: allProductsCostValid ? roundHalfAwayFromZero(ingredientCostSum) : null,
			totalExpenses:
				allProductsCostValid && fixedCost !== null
					? roundHalfAwayFromZero(ingredientCostSum + fixedCost)
					: null,
			projectedCash: null,
			reserveDelta: null,
			baselineDelta: null,
			status: 'belum-lengkap',
			statusLabel: STATUS_LABELS['belum-lengkap'],
			headline,
			products,
			ingredientLinks,
			blockingIssues,
			advisories,
			canConfirm: false
		};
	}

	const totalRevenue = roundHalfAwayFromZero(revenueSum);
	const totalIngredientCost = roundHalfAwayFromZero(ingredientCostSum);
	const totalExpenses = roundHalfAwayFromZero(ingredientCostSum + fixedCost);
	const projectedCash = roundHalfAwayFromZero(openingCash + revenueSum - (ingredientCostSum + fixedCost));

	const computed = computeDecisionStatus(projectedCash, reserveLimit, openingCash);

	return {
		periodDisplay: formatPeriodRange(draft.periodStart, draft.periodEnd, draft.periodLabel),
		openingCash,
		reserveLimit,
		fixedCost,
		totalRevenue,
		totalIngredientCost,
		totalExpenses,
		projectedCash,
		reserveDelta: computed.reserveDelta,
		baselineDelta: computed.baselineDelta,
		status: computed.status,
		statusLabel: computed.statusLabel,
		headline: computed.headline,
		products,
		ingredientLinks,
		blockingIssues,
		advisories,
		canConfirm: true
	};
}
