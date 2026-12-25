import type {
	ActionPlanDraft,
	ActionPlanProjection,
	PlanReviewStatus
} from '$lib/contracts/action-plan';
import { roundHalfAwayFromZero } from '$lib/utils/format';

function isValidNonNegativeSafeInt(value: number): boolean {
	return Number.isFinite(value) && Number.isInteger(value) && value >= 0 && Number.isSafeInteger(value);
}

/**
 * Menghitung proyeksi kas deterministik sesuai PLD:
 * kas_akhir = saldo_awal + (harga_jual - biaya_bahan) * volume - biaya_tetap - biaya_tindakan.
 * Mengembalikan null bila nilai tidak valid atau biaya tindakan belum diketahui.
 */
export function calculateEndingCash(
	openingCash: number,
	unitPrice: number,
	ingredientCostPerUnit: number,
	volume: number,
	fixedCost: number,
	actionCost: number
): number | null {
	if (
		!isValidNonNegativeSafeInt(openingCash) ||
		!isValidNonNegativeSafeInt(unitPrice) ||
		!isValidNonNegativeSafeInt(ingredientCostPerUnit) ||
		!isValidNonNegativeSafeInt(volume) ||
		!isValidNonNegativeSafeInt(fixedCost) ||
		!isValidNonNegativeSafeInt(actionCost)
	) {
		return null;
	}

	const margin = unitPrice - ingredientCostPerUnit;
	const gross = margin * volume;
	if (!Number.isSafeInteger(gross)) {
		return null;
	}

	const ending = openingCash + gross - fixedCost - actionCost;
	if (!Number.isSafeInteger(ending)) {
		return null;
	}
	return roundHalfAwayFromZero(ending);
}

export function evaluateActionPlan(
	plan: ActionPlanDraft,
	editedPrice: number,
	editedVolume: number,
	editedReserveLimit?: number
): ActionPlanProjection {
	const reserveLimit = editedReserveLimit ?? plan.initialCondition.reserveLimit;
	const costKnown = plan.actionCost !== null && isValidNonNegativeSafeInt(plan.actionCost);
	const assumptionsChanged =
		editedPrice !== plan.proposedPrice ||
		editedVolume !== plan.proposedVolume ||
		reserveLimit !== plan.initialCondition.reserveLimit;

	if (!costKnown) {
		return {
			endingCash: null,
			benefitVsBaseline: null,
			reserveDelta: null,
			riskEndingCash: null,
			riskReserveDelta: null,
			costKnown: false,
			meetsReserve: false,
			assumptionsChanged,
			effectiveStatus: 'belum-lengkap',
			statusNote:
				'Biaya tindakan belum diketahui dan tidak dianggap gratis. Lengkapi perkiraan biaya sebelum meminta persetujuan.'
		};
	}

	const actionCost = plan.actionCost as number;
	const endingCash = calculateEndingCash(
		plan.initialCondition.openingCash,
		editedPrice,
		plan.initialCondition.ingredientCostPerUnit,
		editedVolume,
		plan.initialCondition.fixedCost,
		actionCost
	);

	const riskEndingCash = calculateEndingCash(
		plan.initialCondition.openingCash,
		editedPrice,
		plan.initialCondition.ingredientCostPerUnit,
		plan.riskScenario.volume,
		plan.initialCondition.fixedCost,
		actionCost
	);

	if (endingCash === null || !isValidNonNegativeSafeInt(reserveLimit)) {
		return {
			endingCash: null,
			benefitVsBaseline: null,
			reserveDelta: null,
			riskEndingCash: null,
			riskReserveDelta: null,
			costKnown: true,
			meetsReserve: false,
			assumptionsChanged,
			effectiveStatus: 'belum-lengkap',
			statusNote: 'Angka harga atau jumlah porsi belum valid untuk dihitung.'
		};
	}

	const benefitVsBaseline = endingCash - plan.initialCondition.baselineEndingCash;
	const reserveDelta = endingCash - reserveLimit;
	const riskReserveDelta = riskEndingCash !== null ? riskEndingCash - reserveLimit : null;
	const meetsReserve = reserveDelta >= 0;

	let effectiveStatus: PlanReviewStatus = plan.reviewStatus;
	let statusNote = 'Rencana siap ditinjau sebelum disetujui.';

	if (assumptionsChanged) {
		effectiveStatus = 'perlu-tinjau-ulang';
		statusNote =
			'Asumsi berubah dari draf sebelumnya. Status tinjauan lama dibatalkan dan perlu ditinjau ulang.';
	} else if (!meetsReserve) {
		statusNote = 'Perkiraan kas akhir masih di bawah batas aman yang ditetapkan.';
	}

	return {
		endingCash,
		benefitVsBaseline,
		reserveDelta,
		riskEndingCash,
		riskReserveDelta,
		costKnown: true,
		meetsReserve,
		assumptionsChanged,
		effectiveStatus,
		statusNote
	};
}
