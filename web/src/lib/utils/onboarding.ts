import type {
	IngredientProductLink,
	OnboardingDraft,
	OnboardingFieldErrors,
	OnboardingIngredientDraft,
	OnboardingProductDraft,
	OnboardingProductKind,
	OnboardingReviewSummary,
	OnboardingStepId,
	OnboardingStepMeta,
	OnboardingSupplierDraft,
	OnboardingValidationResult,
	ProductReviewItem
} from '$lib/contracts/onboarding';
import { computeDecisionStatus, STATUS_LABELS } from './format';

export const ONBOARDING_STEPS: OnboardingStepMeta[] = [
	{
		id: 'usaha-periode',
		number: 1,
		label: 'Usaha & Periode',
		shortLabel: 'Usaha',
		description: 'Catat nama usaha dan rentang satu minggu (7 hari kalender) yang ingin diperiksa.'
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
		description: 'Hubungkan produk atau layanan yang dijual dengan jumlah, harga jual, dan bahan bila ada.'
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

const MS_PER_DAY = 86_400_000;
const ONE_WEEK_SPAN_DAYS = 6; // 7 hari kalender inklusif (mis. 7–13 Des).
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BIGINT = BigInt(Number.MIN_SAFE_INTEGER);
const MAX_QUANTITY_TEXT_LENGTH = 40;
const MAX_QUANTITY_FRACTION_DIGITS = 12;

interface ScaledDecimal {
	value: bigint;
	scale: number;
}

const ZERO_DECIMAL: ScaledDecimal = { value: 0n, scale: 0 };

function normalizeScaledDecimal(value: bigint, scale: number): ScaledDecimal {
	if (value === 0n) return ZERO_DECIMAL;
	let v = value;
	let s = scale;
	while (s > 0 && v % 10n === 0n) {
		v /= 10n;
		s -= 1;
	}
	return { value: v, scale: s };
}

function addScaledDecimal(a: ScaledDecimal, b: ScaledDecimal): ScaledDecimal {
	if (a.value === 0n) return b;
	if (b.value === 0n) return a;
	if (a.scale === b.scale) {
		return normalizeScaledDecimal(a.value + b.value, a.scale);
	}
	const maxScale = Math.max(a.scale, b.scale);
	const aScaled = a.value * 10n ** BigInt(maxScale - a.scale);
	const bScaled = b.value * 10n ** BigInt(maxScale - b.scale);
	return normalizeScaledDecimal(aScaled + bScaled, maxScale);
}

function mulScaledDecimal(a: ScaledDecimal, b: ScaledDecimal): ScaledDecimal {
	if (a.value === 0n || b.value === 0n) return ZERO_DECIMAL;
	return normalizeScaledDecimal(a.value * b.value, a.scale + b.scale);
}

function roundScaledHalfAwayFromZero(decimal: ScaledDecimal): bigint {
	const normalized = normalizeScaledDecimal(decimal.value, decimal.scale);
	if (normalized.scale === 0) return normalized.value;
	const denominator = 10n ** BigInt(normalized.scale);
	const isNegative = normalized.value < 0n;
	const absValue = isNegative ? -normalized.value : normalized.value;
	const quotient = absValue / denominator;
	const remainder = absValue % denominator;
	const roundedAbs = remainder * 2n >= denominator ? quotient + 1n : quotient;
	return isNegative ? -roundedAbs : roundedAbs;
}

function bigIntToSafeNumber(value: bigint): number | null {
	if (value < MIN_SAFE_BIGINT || value > MAX_SAFE_BIGINT) return null;
	return Number(value);
}

function parseNonNegativeIntegerBigInt(raw: string): bigint | null {
	const trimmed = raw.trim();
	if (!/^\d+$/.test(trimmed)) return null;
	if (trimmed.replace(/^0+/, '').length > 16) return null;
	const parsed = BigInt(trimmed);
	if (parsed < 0n || parsed > MAX_SAFE_BIGINT) return null;
	return parsed;
}

function parseSignedIntegerBigInt(raw: string): bigint | null {
	const trimmed = raw.trim();
	if (!/^-?\d+$/.test(trimmed)) return null;
	const digits = trimmed.startsWith('-') ? trimmed.slice(1) : trimmed;
	if (digits.replace(/^0+/, '').length > 16) return null;
	const parsed = BigInt(trimmed);
	if (parsed < MIN_SAFE_BIGINT || parsed > MAX_SAFE_BIGINT) return null;
	return parsed;
}

function parsePositiveQuantityDecimal(raw: string): ScaledDecimal | null {
	const trimmed = raw.trim();
	if (trimmed === '' || trimmed.length > MAX_QUANTITY_TEXT_LENGTH) return null;
	const match = /^(\d+)(?:\.(\d+))?$/.exec(trimmed);
	if (!match) return null;
	const intPart = match[1].replace(/^0+/, '') || '0';
	const fracPart = (match[2] ?? '').replace(/0+$/, '');
	if (intPart.length > 16) return null;
	if (fracPart.length > MAX_QUANTITY_FRACTION_DIGITS) return null;
	const intBig = BigInt(intPart);
	if (intBig > MAX_SAFE_BIGINT) return null;
	const value = BigInt(intPart + fracPart);
	if (value <= 0n) return null;
	return normalizeScaledDecimal(value, fracPart.length);
}

export function getProductKind(product: Pick<OnboardingProductDraft, 'kind'>): OnboardingProductKind {
	return product.kind === 'layanan' ? 'layanan' : 'produk';
}

export function isBlank(raw: string): boolean {
	return raw.trim() === '';
}

/**
 * Memvalidasi string tanggal ISO (YYYY-MM-DD) terhadap kalender nyata.
 * Mengembalikan timestamp UTC tengah malam bila valid, atau null bila tidak valid.
 */
export function parseIsoDateUtc(isoDate: string): number | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null;
	const dt = new Date(0);
	dt.setUTCFullYear(year, month - 1, day);
	if (
		dt.getUTCFullYear() !== year ||
		dt.getUTCMonth() !== month - 1 ||
		dt.getUTCDate() !== day
	) {
		return null;
	}
	return dt.getTime();
}

/**
 * Membaca nominal rupiah bulat non-negatif.
 * String kosong selalu dikembalikan sebagai null (bukan 0).
 */
export function parseOptionalRupiah(raw: string): number | null {
	const parsed = parseNonNegativeIntegerBigInt(raw);
	return parsed !== null ? Number(parsed) : null;
}

/**
 * Membaca saldo awal rupiah bulat, termasuk saldo defisit.
 * String kosong selalu dikembalikan sebagai null (bukan 0).
 */
export function parseOptionalOpeningCash(raw: string): number | null {
	const parsed = parseSignedIntegerBigInt(raw);
	return parsed !== null ? Number(parsed) : null;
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
	const decimal = parsePositiveQuantityDecimal(raw);
	if (!decimal) return null;
	const parsed = Number(raw.trim());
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
	if (/^-/.test(trimmed)) {
		if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
			return `${label} tidak boleh negatif. Masukkan angka mulai dari 0.`;
		}
		return `${label} harus berupa angka yang valid tanpa titik pemisah ribuan atau huruf.`;
	}
	if (/^\d+\.\d+$/.test(trimmed)) {
		return `${label} harus berupa ${unitDescription} utuh tanpa pecahan atau titik pemisah ribuan.`;
	}
	if (!/^\d+$/.test(trimmed)) {
		return `${label} harus berupa angka yang valid tanpa titik pemisah ribuan atau huruf.`;
	}
	if (parseNonNegativeIntegerBigInt(trimmed) === null) {
		return `${label} melebihi batas hitung aman. Periksa kembali angka Anda.`;
	}
	return null;
}

export function validateMonetaryField(raw: string, label: string): string | null {
	return validateNonNegativeIntegerText(raw, label, 'rupiah');
}

export function validateOpeningCashField(raw: string, label: string): string | null {
	const trimmed = raw.trim();
	if (trimmed === '') {
		return `${label} belum diisi. Kolom kosong tidak dianggap nol.`;
	}
	if (/^-?\d+\.\d+$/.test(trimmed)) {
		return `${label} harus berupa rupiah utuh tanpa pecahan atau titik pemisah ribuan.`;
	}
	if (!/^-?\d+$/.test(trimmed)) {
		return `${label} harus berupa angka yang valid tanpa titik pemisah ribuan atau huruf.`;
	}
	if (parseSignedIntegerBigInt(trimmed) === null) {
		return `${label} melebihi batas hitung aman. Periksa kembali angka Anda.`;
	}
	return null;
}

export function validateVolumeField(raw: string, label: string): string | null {
	return validateNonNegativeIntegerText(raw, label, 'jumlah');
}

export function validateQuantityField(raw: string, label: string): string | null {
	const trimmed = raw.trim();
	if (trimmed === '') {
		return `${label} belum diisi. Kolom kosong tidak dianggap nol.`;
	}
	if (trimmed.length > MAX_QUANTITY_TEXT_LENGTH) {
		return `${label} melebihi batas hitung aman. Periksa kembali angka Anda.`;
	}
	if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
		return `${label} harus berupa angka yang valid.`;
	}
	if (trimmed.startsWith('-')) {
		return `${label} harus lebih besar dari nol.`;
	}
	const match = /^(\d+)(?:\.(\d+))?$/.exec(trimmed);
	if (!match) {
		return `${label} harus berupa angka yang valid.`;
	}
	const intPart = match[1].replace(/^0+/, '') || '0';
	const fracPart = (match[2] ?? '').replace(/0+$/, '');
	if (intPart === '0' && fracPart === '') {
		return `${label} harus lebih besar dari nol.`;
	}
	if (intPart.length > 16 || BigInt(intPart) > MAX_SAFE_BIGINT) {
		return `${label} melebihi batas hitung aman. Periksa kembali angka Anda.`;
	}
	if (fracPart.length > MAX_QUANTITY_FRACTION_DIGITS) {
		return `${label} maksimal mendukung ${MAX_QUANTITY_FRACTION_DIGITS} angka di belakang koma.`;
	}
	return null;
}

export function formatIsoDateShort(isoDate: string): string {
	const trimmed = isoDate.trim();
	if (parseIsoDateUtc(trimmed) === null) return trimmed;
	const [yearText, monthText, dayText] = trimmed.split('-');
	const monthLabel = MONTHS_ID[Number(monthText) - 1];
	return `${Number(dayText)} ${monthLabel} ${Number(yearText)}`;
}

export function formatPeriodRange(start: string, end: string, label?: string): string {
	const s = start.trim();
	const e = end.trim();
	const lbl = label?.trim() ?? '';

	if (s && e) {
		const startMs = parseIsoDateUtc(s);
		const endMs = parseIsoDateUtc(e);
		let rangeText: string;
		if (startMs !== null && endMs !== null) {
			if (s === e) {
				rangeText = formatIsoDateShort(s);
			} else {
				const [sy, sm, sd] = s.split('-');
				const [ey, em, ed] = e.split('-');
				if (sy === ey && sm === em) {
					const monthLabel = MONTHS_ID[Number(sm) - 1];
					rangeText = `${Number(sd)}–${Number(ed)} ${monthLabel} ${Number(sy)}`;
				} else {
					rangeText = `${formatIsoDateShort(s)} – ${formatIsoDateShort(e)}`;
				}
			}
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

export function createEmptyProduct(
	id: string,
	kind: OnboardingProductKind = 'produk'
): OnboardingProductDraft {
	return {
		id,
		kind,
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
		const startMs = isBlank(draft.periodStart) ? null : parseIsoDateUtc(draft.periodStart);
		const endMs = isBlank(draft.periodEnd) ? null : parseIsoDateUtc(draft.periodEnd);

		if (isBlank(draft.periodStart)) {
			errors['periodStart'] = 'Tanggal mulai periode wajib diisi.';
		} else if (startMs === null) {
			errors['periodStart'] = 'Tanggal mulai periode tidak valid di kalender.';
		}

		if (isBlank(draft.periodEnd)) {
			errors['periodEnd'] = 'Tanggal selesai periode wajib diisi.';
		} else if (endMs === null) {
			errors['periodEnd'] = 'Tanggal selesai periode tidak valid di kalender.';
		}

		if (startMs !== null && endMs !== null) {
			if (endMs < startMs) {
				errors['periodEnd'] = 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.';
			} else if (endMs - startMs !== ONE_WEEK_SPAN_DAYS * MS_PER_DAY) {
				errors['periodEnd'] =
					'Periode harus tepat satu minggu (7 hari kalender, termasuk tanggal mulai dan selesai).';
			}
		}
		return errors;
	}

	if (step === 'kas-batas') {
		const openingError = validateOpeningCashField(draft.openingCash, 'Saldo awal');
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
			const kind = getProductKind(product);
			const kindLabel = kind === 'layanan' ? 'layanan' : 'produk';
			const pLabel = product.name.trim() || `${kind === 'layanan' ? 'Layanan' : 'Produk'} ${i + 1}`;
			const pPrefix = `product.${product.id}`;

			if (isBlank(product.name)) {
				errors[`${pPrefix}.name`] = `Nama ${kindLabel} ${i + 1} wajib diisi.`;
			}
			if (isBlank(product.unit)) {
				errors[`${pPrefix}.unit`] = `Satuan ${pLabel} wajib diisi.`;
			}
			const volError = validateVolumeField(product.volume, `Volume terjual ${pLabel}`);
			if (volError) errors[`${pPrefix}.volume`] = volError;

			const priceError = validateMonetaryField(product.sellingPrice, `Harga jual ${pLabel}`);
			if (priceError) errors[`${pPrefix}.sellingPrice`] = priceError;

			if (kind === 'produk' && product.ingredients.length === 0) {
				errors[`${pPrefix}.ingredients`] =
					`Tambahkan minimal satu bahan untuk ${pLabel}, atau ubah jenis menjadi Layanan bila tidak memakai bahan.`;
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
	const openingCashBig = parseSignedIntegerBigInt(draft.openingCash);
	const reserveLimitBig = parseNonNegativeIntegerBigInt(draft.reserveLimit);
	const fixedCostBig = parseNonNegativeIntegerBigInt(draft.fixedCost);

	const openingCash = openingCashBig !== null ? Number(openingCashBig) : null;
	const reserveLimit = reserveLimitBig !== null ? Number(reserveLimitBig) : null;
	const fixedCost = fixedCostBig !== null ? Number(fixedCostBig) : null;

	const supplierMap = new Map(draft.suppliers.map((s) => [s.id, s]));

	const blockingIssues: OnboardingReviewSummary['blockingIssues'] = [];
	const stepOrder: Array<Exclude<OnboardingStepId, 'tinjauan'>> = [
		'usaha-periode',
		'kas-batas',
		'produk-resep',
		'pemasok'
	];
	for (const step of stepOrder) {
		for (const [fieldKey, message] of Object.entries(validation.stepErrors[step])) {
			blockingIssues.push({ step, fieldKey, message });
		}
	}

	const products: ProductReviewItem[] = [];
	const ingredientLinks: IngredientProductLink[] = [];
	const advisories: string[] = [];

	let allProductsRevenueValid = draft.products.length > 0;
	let allProductsCostValid = draft.products.length > 0;
	let revenueSumBig = 0n;
	let ingredientCostSumDecimal = ZERO_DECIMAL;
	let hasRevenueOverflow = false;
	let hasIngredientCostOverflow = false;

	for (let i = 0; i < draft.products.length; i++) {
		const product = draft.products[i];
		const kind = getProductKind(product);
		const productName = product.name.trim() || `${kind === 'layanan' ? 'Layanan' : 'Produk'} ${i + 1}`;
		const productUnit = product.unit.trim() || 'satuan';
		const volumeBig = parseNonNegativeIntegerBigInt(product.volume);
		const sellingPriceBig = parseNonNegativeIntegerBigInt(product.sellingPrice);
		const volume = volumeBig !== null ? Number(volumeBig) : null;
		const sellingPrice = sellingPriceBig !== null ? Number(sellingPriceBig) : null;

		let revenue: number | null = null;
		if (volumeBig !== null && sellingPriceBig !== null) {
			const rawRevBig = volumeBig * sellingPriceBig;
			revenue = bigIntToSafeNumber(rawRevBig);
			if (revenue === null) {
				hasRevenueOverflow = true;
				blockingIssues.push({
					step: 'produk-resep',
					fieldKey: `product.${product.id}.volume`,
					message: `Penerimaan ${productName} melebihi batas hitung aman. Periksa kembali volume atau harga jual.`
				});
			} else {
				revenueSumBig += rawRevBig;
			}
		}
		if (revenue === null) {
			allProductsRevenueValid = false;
		}

		let costPerProductDecimal = ZERO_DECIMAL;
		let allIngredientsComplete = kind === 'layanan' || product.ingredients.length > 0;

		for (let j = 0; j < product.ingredients.length; j++) {
			const ing = product.ingredients[j];
			const ingDisplay = ing.name.trim() || `Bahan ${j + 1}`;
			const qtyDecimal = parsePositiveQuantityDecimal(ing.quantityPerUnit);
			const qtyNumber = qtyDecimal !== null ? parseOptionalQuantity(ing.quantityPerUnit) : null;
			const unitPriceBig = parseNonNegativeIntegerBigInt(ing.unitPrice);
			const unitPrice = unitPriceBig !== null ? Number(unitPriceBig) : null;
			const supplier = ing.supplierId ? supplierMap.get(ing.supplierId) : undefined;

			let ingCostDecimal: ScaledDecimal | null = null;
			let costPerProduct: number | null = null;
			if (qtyDecimal !== null && unitPriceBig !== null) {
				ingCostDecimal = mulScaledDecimal(qtyDecimal, { value: unitPriceBig, scale: 0 });
				costPerProduct = bigIntToSafeNumber(roundScaledHalfAwayFromZero(ingCostDecimal));
				if (costPerProduct === null) {
					hasIngredientCostOverflow = true;
					blockingIssues.push({
						step: 'produk-resep',
						fieldKey: `ingredient.${ing.id}.unitPrice`,
						message: `Biaya ${ingDisplay} per ${productUnit} pada ${productName} melebihi batas hitung aman.`
					});
				} else {
					costPerProductDecimal = addScaledDecimal(costPerProductDecimal, ingCostDecimal);
				}
			}
			if (costPerProduct === null) {
				allIngredientsComplete = false;
			}

			let totalCostForVolume: number | null = null;
			if (ingCostDecimal !== null && volumeBig !== null) {
				const ingTotalDecimal = mulScaledDecimal(ingCostDecimal, { value: volumeBig, scale: 0 });
				totalCostForVolume = bigIntToSafeNumber(roundScaledHalfAwayFromZero(ingTotalDecimal));
				if (totalCostForVolume === null) {
					allIngredientsComplete = false;
					hasIngredientCostOverflow = true;
					blockingIssues.push({
						step: 'produk-resep',
						fieldKey: `ingredient.${ing.id}.quantityPerUnit`,
						message: `Total biaya ${ingDisplay} untuk ${productName} melebihi batas hitung aman.`
					});
				}
			}

			ingredientLinks.push({
				ingredientId: ing.id,
				ingredientName: ingDisplay,
				productId: product.id,
				productName,
				productUnit,
				productVolume: volume,
				supplierId: supplier ? supplier.id : '',
				supplierName: supplier ? supplier.name.trim() || null : null,
				quantityPerUnit: qtyNumber,
				quantityPerUnitDisplay: qtyDecimal !== null ? ing.quantityPerUnit.trim() : null,
				unit: ing.unit.trim() || 'satuan',
				unitPrice,
				costPerProduct,
				totalCostForVolume,
				hasPrice: unitPrice !== null,
				hasSupplier: Boolean(supplier && supplier.name.trim())
			});

			if (!supplier || isBlank(supplier.name)) {
				advisories.push(
					`${ingDisplay} pada ${productName} belum terhubung ke pemasok.`
				);
			}
		}

		let productCostPerUnit: number | null = null;
		if (allIngredientsComplete) {
			productCostPerUnit = bigIntToSafeNumber(roundScaledHalfAwayFromZero(costPerProductDecimal));
			if (productCostPerUnit === null) {
				allIngredientsComplete = false;
				hasIngredientCostOverflow = true;
				blockingIssues.push({
					step: 'produk-resep',
					fieldKey: `product.${product.id}.ingredients`,
					message: `Total biaya bahan per ${productUnit} untuk ${productName} melebihi batas hitung aman.`
				});
			}
		}

		let totalIngredientCost: number | null = null;
		if (allIngredientsComplete && volumeBig !== null) {
			const prodTotalDecimal = mulScaledDecimal(costPerProductDecimal, { value: volumeBig, scale: 0 });
			totalIngredientCost = bigIntToSafeNumber(roundScaledHalfAwayFromZero(prodTotalDecimal));
			if (totalIngredientCost === null) {
				hasIngredientCostOverflow = true;
				blockingIssues.push({
					step: 'produk-resep',
					fieldKey: `product.${product.id}.volume`,
					message: `Total biaya bahan untuk ${productName} melebihi batas hitung aman.`
				});
			} else {
				// Pertahankan presisi desimal penuh tanpa pembulatan antara antarproduk.
				ingredientCostSumDecimal = addScaledDecimal(ingredientCostSumDecimal, prodTotalDecimal);
			}
		}
		if (totalIngredientCost === null) {
			allProductsCostValid = false;
		}

		products.push({
			productId: product.id,
			kind,
			name: productName,
			unit: productUnit,
			volume,
			sellingPrice,
			revenue,
			costPerProduct: productCostPerUnit,
			totalIngredientCost,
			ingredientCount: product.ingredients.length
		});
	}

	const totalRevenueCandidate = allProductsRevenueValid
		? bigIntToSafeNumber(revenueSumBig)
		: null;
	if (allProductsRevenueValid && totalRevenueCandidate === null) {
		hasRevenueOverflow = true;
		blockingIssues.push({
			step: 'produk-resep',
			fieldKey: 'products.revenueOverflow',
			message:
				'Total penerimaan seluruh produk dan layanan melebihi batas hitung aman. Periksa kembali volume atau harga jual.'
		});
	}

	const totalIngredientCostBig = allProductsCostValid
		? roundScaledHalfAwayFromZero(ingredientCostSumDecimal)
		: null;
	const totalIngredientCostCandidate =
		totalIngredientCostBig !== null ? bigIntToSafeNumber(totalIngredientCostBig) : null;
	if (allProductsCostValid && totalIngredientCostCandidate === null) {
		hasIngredientCostOverflow = true;
		blockingIssues.push({
			step: 'produk-resep',
			fieldKey: 'products.costOverflow',
			message:
				'Total biaya bahan seluruh produk dan layanan melebihi batas hitung aman. Periksa kembali jumlah pakai, harga bahan, atau volume.'
		});
	}

	const totalExpensesDecimal =
		totalIngredientCostCandidate !== null && totalIngredientCostBig !== null && fixedCostBig !== null
			? addScaledDecimal(ingredientCostSumDecimal, { value: fixedCostBig, scale: 0 })
			: null;
	const totalExpensesBig =
		totalExpensesDecimal !== null ? roundScaledHalfAwayFromZero(totalExpensesDecimal) : null;
	const totalExpensesCandidate =
		totalExpensesBig !== null ? bigIntToSafeNumber(totalExpensesBig) : null;
	if (totalExpensesBig !== null && totalExpensesCandidate === null) {
		blockingIssues.push({
			step: 'kas-batas',
			fieldKey: 'fixedCost',
			message:
				'Total pengeluaran (biaya bahan ditambah biaya tetap) melebihi batas hitung aman. Periksa kembali biaya tetap atau biaya bahan.'
		});
	}

	const projectedCashDecimal =
		openingCashBig !== null && totalRevenueCandidate !== null && totalExpensesDecimal !== null
			? addScaledDecimal(
					addScaledDecimal(
						{ value: openingCashBig, scale: 0 },
						{ value: revenueSumBig, scale: 0 }
					),
					{ value: -totalExpensesDecimal.value, scale: totalExpensesDecimal.scale }
				)
			: null;
	const projectedCashBig =
		projectedCashDecimal !== null ? roundScaledHalfAwayFromZero(projectedCashDecimal) : null;
	const projectedCashCandidate =
		projectedCashBig !== null ? bigIntToSafeNumber(projectedCashBig) : null;
	if (projectedCashBig !== null && projectedCashCandidate === null) {
		blockingIssues.push({
			step: 'kas-batas',
			fieldKey: 'openingCash',
			message:
				'Perkiraan kas akhir melebihi batas hitung aman. Periksa kembali saldo awal, penerimaan, dan pengeluaran.'
		});
	}

	const reserveDeltaCandidate =
		projectedCashBig !== null && reserveLimitBig !== null
			? bigIntToSafeNumber(projectedCashBig - reserveLimitBig)
			: null;
	if (projectedCashCandidate !== null && reserveLimitBig !== null && reserveDeltaCandidate === null) {
		blockingIssues.push({
			step: 'kas-batas',
			fieldKey: 'reserveLimit',
			message:
				'Selisih kas akhir terhadap batas aman melebihi batas hitung aman. Periksa kembali batas aman kas Anda.'
		});
	}

	const baselineDeltaCandidate =
		projectedCashBig !== null && openingCashBig !== null
			? bigIntToSafeNumber(projectedCashBig - openingCashBig)
			: null;
	if (projectedCashCandidate !== null && openingCashBig !== null && baselineDeltaCandidate === null) {
		blockingIssues.push({
			step: 'kas-batas',
			fieldKey: 'openingCash',
			message:
				'Perubahan kas terhadap saldo awal melebihi batas hitung aman. Periksa kembali angka usaha Anda.'
		});
	}

	const canComputeCash =
		validation.isValid &&
		!hasRevenueOverflow &&
		!hasIngredientCostOverflow &&
		openingCash !== null &&
		reserveLimit !== null &&
		fixedCost !== null &&
		totalRevenueCandidate !== null &&
		totalIngredientCostCandidate !== null &&
		totalExpensesCandidate !== null &&
		projectedCashCandidate !== null &&
		reserveDeltaCandidate !== null &&
		baselineDeltaCandidate !== null;

	const computed = canComputeCash
		? computeDecisionStatus(projectedCashCandidate, reserveLimit, openingCash)
		: null;

	if (!canComputeCash || !computed || computed.status === 'belum-lengkap') {
		const headline =
			blockingIssues.length > 0
				? 'Draf belum lengkap atau ada angka yang perlu diperbaiki'
				: 'Lengkapi data usaha untuk melihat perkiraan sisa uang';
		return {
			periodDisplay: formatPeriodRange(draft.periodStart, draft.periodEnd, draft.periodLabel),
			openingCash,
			reserveLimit,
			fixedCost,
			totalRevenue: totalRevenueCandidate,
			totalIngredientCost: totalIngredientCostCandidate,
			totalExpenses: totalExpensesCandidate,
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

	return {
		periodDisplay: formatPeriodRange(draft.periodStart, draft.periodEnd, draft.periodLabel),
		openingCash,
		reserveLimit,
		fixedCost,
		totalRevenue: totalRevenueCandidate,
		totalIngredientCost: totalIngredientCostCandidate,
		totalExpenses: totalExpensesCandidate,
		projectedCash: projectedCashCandidate,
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
