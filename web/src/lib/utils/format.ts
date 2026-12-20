import type { ComputedDecision, StatusKind } from '$lib/contracts/decision';

const idrFormatter = new Intl.NumberFormat('id-ID', {
	maximumFractionDigits: 0
});

export function formatRupiah(amount: number): string {
	const rounded = roundHalfAwayFromZero(amount);
	if (rounded < 0) {
		return `−Rp${idrFormatter.format(Math.abs(rounded))}`;
	}
	return `Rp${idrFormatter.format(rounded)}`;
}

export function formatRupiahDelta(amount: number): string {
	const rounded = roundHalfAwayFromZero(amount);
	if (rounded > 0) {
		return `+Rp${idrFormatter.format(rounded)}`;
	}
	if (rounded < 0) {
		return `−Rp${idrFormatter.format(Math.abs(rounded))}`;
	}
	return 'Rp0';
}

/**
 * Pembulatan ke rupiah terdekat dengan nilai tepat setengah menjauh dari nol
 * sesuai docs/PLD.md.
 */
export function roundHalfAwayFromZero(value: number): number {
	if (!Number.isFinite(value)) {
		throw new Error('Nilai rupiah harus berupa angka yang valid.');
	}
	if (Number.isInteger(value)) return value === 0 ? 0 : value;
	return value > 0 ? Math.floor(value + 0.5) : Math.ceil(value - 0.5);
}

export const STATUS_LABELS: Record<StatusKind, string> = {
	stabil: 'Stabil',
	waspada: 'Waspada',
	kritis: 'Kritis',
	'belum-lengkap': 'Belum cukup data'
};

/**
 * Menurunkan status urgensi secara deterministik dari kas proyeksi,
 * cadangan minimum, dan kas acuan sesuai docs/PLD.md.
 */
export function computeDecisionStatus(
	projectedCash: number | undefined,
	reserveLimit: number | undefined,
	baselineCash?: number
): ComputedDecision {
	if (
		projectedCash === undefined ||
		reserveLimit === undefined ||
		!Number.isFinite(projectedCash) ||
		!Number.isFinite(reserveLimit)
	) {
		return {
			status: 'belum-lengkap',
			statusLabel: STATUS_LABELS['belum-lengkap'],
			reserveDelta: null,
			baselineDelta: null,
			headline: 'Data usaha belum lengkap untuk menghitung sisa uang'
		};
	}

	const projected = roundHalfAwayFromZero(projectedCash);
	const reserve = roundHalfAwayFromZero(reserveLimit);
	const rawReserveDelta = projected - reserve;
	const hasSafeValues =
		Number.isSafeInteger(projected) &&
		Number.isSafeInteger(reserve) &&
		Number.isSafeInteger(rawReserveDelta);

	if (!hasSafeValues) {
		return {
			status: 'belum-lengkap',
			statusLabel: STATUS_LABELS['belum-lengkap'],
			reserveDelta: null,
			baselineDelta: null,
			headline: 'Angka di luar batas hitung aman, periksa kembali masukan'
		};
	}

	const reserveDelta = rawReserveDelta;
	const rawBaselineDelta =
		baselineCash !== undefined && Number.isFinite(baselineCash)
			? projected - roundHalfAwayFromZero(baselineCash)
			: null;
	const baselineDelta =
		rawBaselineDelta !== null && Number.isSafeInteger(rawBaselineDelta)
			? rawBaselineDelta
			: null;

	let status: StatusKind;
	if (reserveDelta < 0) {
		status = 'kritis';
	} else if (baselineDelta !== null && baselineDelta < 0) {
		status = 'waspada';
	} else {
		status = 'stabil';
	}

	let headline: string;
	if (reserveDelta < 0) {
		headline = `Uang belanja kurang ${formatRupiah(Math.abs(reserveDelta))} dari batas aman`;
	} else if (reserveDelta > 0) {
		headline = `Uang belanja lebih ${formatRupiah(reserveDelta)} dari batas aman`;
	} else {
		headline = 'Uang belanja tepat pada batas aman';
	}

	return {
		status,
		statusLabel: STATUS_LABELS[status],
		reserveDelta,
		baselineDelta,
		headline
	};
}
