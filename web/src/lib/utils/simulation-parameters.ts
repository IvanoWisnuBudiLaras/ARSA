import type {
	SimulationParameterContext,
	SimulationParameterErrors,
	SimulationParameterInputDraft,
	SimulationParameterResult,
	SimulationParameterValues
} from '@/lib/contracts/simulation-parameters';

export function formatRupiah(amount: number): string {
	const roundedAbs = Math.round(Math.abs(amount));
	const formatted = new Intl.NumberFormat('id-ID').format(roundedAbs);
	return amount < 0 && roundedAbs > 0 ? `−Rp${formatted}` : `Rp${formatted}`;
}

export function formatSignedRupiah(amount: number): string {
	const roundedAbs = Math.round(Math.abs(amount));
	if (roundedAbs === 0) return 'Rp0';
	const formatted = new Intl.NumberFormat('id-ID').format(roundedAbs);
	return amount < 0 ? `−Rp${formatted}` : `+Rp${formatted}`;
}

export function toInputDraft(values: SimulationParameterValues): SimulationParameterInputDraft {
	return {
		unitPrice: String(values.unitPrice),
		volume: String(values.volume),
		unitMaterialCost: String(values.unitMaterialCost)
	};
}

function parseNonNegativeInteger(raw: string, label: string): { value?: number; error?: string } {
	const trimmed = raw.trim();
	if (trimmed === '') {
		return { error: `${label} tidak boleh kosong.` };
	}
	const parsed = Number(trimmed);
	if (!Number.isFinite(parsed)) {
		return { error: `${label} harus berupa angka yang benar.` };
	}
	if (parsed < 0) {
		return { error: `${label} tidak boleh negatif.` };
	}
	if (!Number.isInteger(parsed)) {
		return { error: `${label} harus berupa bilangan bulat.` };
	}
	if (!Number.isSafeInteger(parsed)) {
		return { error: `${label} terlalu besar untuk dihitung dengan akurat.` };
	}
	return { value: parsed };
}

export function validateSimulationParameters(draft: SimulationParameterInputDraft): {
	valid: boolean;
	values?: SimulationParameterValues;
	errors: SimulationParameterErrors;
} {
	const errors: SimulationParameterErrors = {};

	const priceCheck = parseNonNegativeInteger(draft.unitPrice, 'Harga jual per porsi');
	if (priceCheck.error) errors.unitPrice = priceCheck.error;

	const volumeCheck = parseNonNegativeInteger(draft.volume, 'Perkiraan porsi terjual');
	if (volumeCheck.error) errors.volume = volumeCheck.error;

	const materialCheck = parseNonNegativeInteger(draft.unitMaterialCost, 'Biaya bahan per porsi');
	if (materialCheck.error) errors.unitMaterialCost = materialCheck.error;

	if (
		priceCheck.value === undefined ||
		volumeCheck.value === undefined ||
		materialCheck.value === undefined
	) {
		return { valid: false, errors };
	}

	return {
		valid: true,
		values: {
			unitPrice: priceCheck.value,
			volume: volumeCheck.value,
			unitMaterialCost: materialCheck.value
		},
		errors
	};
}

export function isLatestRequestId(requestId: number, activeRequestId: number): boolean {
	return requestId === activeRequestId;
}

export function isValidContext(payload: unknown): payload is SimulationParameterContext {
	if (!payload || typeof payload !== 'object') return false;
	const data = payload as Record<string, unknown>;
	return (
		typeof data.businessName === 'string' &&
		typeof data.periodLabel === 'string' &&
		data.currency === 'IDR' &&
		isFiniteObject(data.baseline, [
			'openingCash',
			'fixedCost',
			'reserveLimit',
			'unitPrice',
			'unitMaterialCost',
			'volume',
			'closingCash',
			'reserveGap'
		]) &&
		isFiniteObject(data.risk, [
			'unitPrice',
			'unitMaterialCost',
			'volume',
			'closingCash',
			'reserveGap'
		]) &&
		typeof (data.risk as Record<string, unknown>).title === 'string' &&
		typeof (data.risk as Record<string, unknown>).summary === 'string' &&
		isFiniteObject(data.initialParameters, ['unitPrice', 'volume', 'unitMaterialCost'])
	);
}

export function isValidResult(payload: unknown): payload is SimulationParameterResult {
	if (!payload || typeof payload !== 'object') return false;
	const data = payload as Record<string, unknown>;
	return (
		isFiniteObject(data.parameters, ['unitPrice', 'volume', 'unitMaterialCost']) &&
		typeof data.revenue === 'number' &&
		Number.isFinite(data.revenue) &&
		typeof data.materialTotal === 'number' &&
		Number.isFinite(data.materialTotal) &&
		typeof data.fixedCost === 'number' &&
		Number.isFinite(data.fixedCost) &&
		typeof data.closingCash === 'number' &&
		Number.isFinite(data.closingCash) &&
		typeof data.reserveGap === 'number' &&
		Number.isFinite(data.reserveGap) &&
		typeof data.deltaFromRisk === 'number' &&
		Number.isFinite(data.deltaFromRisk) &&
		typeof data.deltaFromBaseline === 'number' &&
		Number.isFinite(data.deltaFromBaseline)
	);
}

function isFiniteObject(value: unknown, keys: string[]): boolean {
	if (!value || typeof value !== 'object') return false;
	const record = value as Record<string, unknown>;
	return keys.every((key) => typeof record[key] === 'number' && Number.isFinite(record[key]));
}
