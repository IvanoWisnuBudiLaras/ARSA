import type {
	EvaluationContext,
	EvaluationDraft,
	EvaluationPreview,
	EvaluationSubmission
} from '$lib/contracts/evaluation';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

export type EvaluationField = 'periodWeek' | 'executionStatus' | 'actualCash' | 'form';

export type EvaluationValidation =
	| { valid: false; errors: Partial<Record<EvaluationField, string>> }
	| { valid: true; preview: EvaluationPreview };

function parseIsoDate(value: string): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
	if (!match) return null;

	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (year < 1900 || year > 9999) return null;

	const date = new Date(Date.UTC(year, month - 1, day));
	if (
		date.getUTCFullYear() !== year ||
		date.getUTCMonth() !== month - 1 ||
		date.getUTCDate() !== day
	) {
		return null;
	}
	return date;
}

function isoWeekOneMonday(year: number): Date {
	const januaryFourth = new Date(Date.UTC(year, 0, 4));
	const weekday = januaryFourth.getUTCDay() || 7;
	return new Date(januaryFourth.getTime() - (weekday - 1) * DAY_MS);
}

export function periodWeekFromStart(periodStart: string): string | null {
	const date = parseIsoDate(periodStart);
	if (!date || date.getUTCDay() !== 1) return null;

	const thursday = new Date(date.getTime() + 3 * DAY_MS);
	const weekYear = thursday.getUTCFullYear();
	const weekNumber = Math.floor((date.getTime() - isoWeekOneMonday(weekYear).getTime()) / WEEK_MS) + 1;
	return `${weekYear}-W${String(weekNumber).padStart(2, '0')}`;
}

export function periodStartFromWeek(periodWeek: string): string | null {
	const match = /^(\d{4})-W(\d{2})$/.exec(periodWeek);
	if (!match) return null;

	const year = Number(match[1]);
	const week = Number(match[2]);
	if (year < 1900 || year > 9999 || week < 1 || week > 53) return null;

	const date = new Date(isoWeekOneMonday(year).getTime() + (week - 1) * WEEK_MS);
	if (periodWeekFromStart(date.toISOString().slice(0, 10)) !== periodWeek) return null;
	return date.toISOString().slice(0, 10);
}

export function validateEvaluationDraft(
	context: EvaluationContext,
	draft: EvaluationDraft
): EvaluationValidation {
	const contextPeriodWeek = periodWeekFromStart(context.periodStart);
	if (
		!contextPeriodWeek ||
		!Number.isSafeInteger(context.projectedCash) ||
		!Number.isSafeInteger(context.reserveLimit)
	) {
		return {
			valid: false,
			errors: { form: 'Data rencana tidak lengkap. Muat ulang rencana sebelum mencatat hasil.' }
		};
	}

	const periodStart = periodStartFromWeek(draft.periodWeek);
	const errors: Partial<Record<EvaluationField, string>> = {};

	if (!draft.periodWeek) {
		errors.periodWeek = 'Pilih minggu hasil usaha.';
	} else if (!periodStart) {
		errors.periodWeek = 'Pilih minggu yang valid.';
	} else if (periodStart !== context.periodStart) {
		errors.periodWeek = 'Pilih minggu yang sama dengan periode rencana.';
	}

	if (!draft.executionStatus) {
		errors.executionStatus = 'Pilih apakah rekomendasi dijalankan.';
	}

	let actualCash: number | undefined;
	if (draft.executionStatus === 'executed') {
		const cashValue = draft.actualCash.trim();
		if (!cashValue) {
			errors.actualCash = 'Isi kas akhir yang tercatat. Kolom kosong tidak dianggap nol.';
		} else {
			const parsedCash = Number(cashValue);
			if (!/^-?\d+$/.test(cashValue) || !Number.isSafeInteger(parsedCash)) {
				errors.actualCash = 'Masukkan kas akhir dalam rupiah utuh.';
			} else {
				actualCash = parsedCash;
			}
		}
	}

	if (Object.keys(errors).length > 0 || !periodStart || !draft.executionStatus) {
		return { valid: false, errors };
	}

	const executed = draft.executionStatus === 'executed';
	const submission: EvaluationSubmission = {
		decision_id: context.decisionId,
		period_start: periodStart,
		executed,
		confirmed: true,
		allow_memory: executed && draft.allowMemory
	};

	if (!executed) {
		return {
			valid: true,
			preview: { submission, forecastDelta: null, reserveGap: null }
		};
	}

	if (actualCash === undefined) {
		return {
			valid: false,
			errors: { actualCash: 'Isi kas akhir yang tercatat. Kolom kosong tidak dianggap nol.' }
		};
	}

	const forecastDelta = actualCash - context.projectedCash;
	const reserveGap = actualCash - context.reserveLimit;
	if (!Number.isSafeInteger(forecastDelta) || !Number.isSafeInteger(reserveGap)) {
		return {
			valid: false,
			errors: { actualCash: 'Angka terlalu besar untuk dibandingkan dengan rencana.' }
		};
	}

	submission.actual_cash = actualCash;
	return {
		valid: true,
		preview: { submission, forecastDelta, reserveGap }
	};
}
