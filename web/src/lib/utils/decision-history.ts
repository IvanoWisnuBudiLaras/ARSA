import type {
	DecisionApprovalStatus,
	DecisionExecutionStatus,
	DecisionHistoryEntry,
	DecisionHistorySnapshot
} from '$lib/contracts/decision-history';

const APPROVAL_LABELS: Record<DecisionApprovalStatus, string> = {
	draf: 'Draf',
	ditolak: 'Ditolak',
	disetujui: 'Disetujui'
};

const EXECUTION_LABELS: Record<DecisionExecutionStatus, string> = {
	belum_dijalankan: 'Belum dijalankan',
	berjalan: 'Sedang berjalan',
	selesai: 'Selesai'
};

export function getApprovalLabel(status: DecisionApprovalStatus): string {
	return APPROVAL_LABELS[status];
}

export function getExecutionLabel(status: DecisionExecutionStatus): string {
	return EXECUTION_LABELS[status];
}

export function isValidDecisionHistoryEntry(input: unknown): input is DecisionHistoryEntry {
	if (!input || typeof input !== 'object') return false;
	const entry = input as Record<string, unknown>;
	return (
		typeof entry.id === 'string' &&
		entry.id.trim().length > 0 &&
		typeof entry.revision === 'number' &&
		Number.isInteger(entry.revision) &&
		entry.revision >= 1 &&
		typeof entry.periodKey === 'string' &&
		entry.periodKey.trim().length > 0 &&
		typeof entry.periodLabel === 'string' &&
		entry.periodLabel.trim().length > 0 &&
		typeof entry.title === 'string' &&
		entry.title.trim().length > 0 &&
		typeof entry.summary === 'string' &&
		entry.summary.trim().length > 0 &&
		typeof entry.decidedAt === 'string' &&
		entry.decidedAt.trim().length > 0 &&
		typeof entry.approvalStatus === 'string' &&
		entry.approvalStatus in APPROVAL_LABELS &&
		typeof entry.executionStatus === 'string' &&
		entry.executionStatus in EXECUTION_LABELS &&
		typeof entry.projectedClosingCash === 'number' &&
		Number.isSafeInteger(entry.projectedClosingCash) &&
		typeof entry.reserveLimit === 'number' &&
		Number.isSafeInteger(entry.reserveLimit) &&
		Array.isArray(entry.assumptions) &&
		entry.assumptions.every(
			(a) =>
				Boolean(a) &&
				typeof a === 'object' &&
				typeof (a as Record<string, unknown>).label === 'string' &&
				typeof (a as Record<string, unknown>).value === 'string'
		)
	);
}

export function isValidDecisionHistorySnapshot(input: unknown): input is DecisionHistorySnapshot {
	if (!input || typeof input !== 'object') return false;
	const data = input as Record<string, unknown>;
	return (
		typeof data.businessId === 'string' &&
		data.businessId.trim().length > 0 &&
		typeof data.businessName === 'string' &&
		data.businessName.trim().length > 0 &&
		Array.isArray(data.periods) &&
		data.periods.every(
			(p) =>
				Boolean(p) &&
				typeof p === 'object' &&
				typeof (p as Record<string, unknown>).key === 'string' &&
				typeof (p as Record<string, unknown>).label === 'string'
		) &&
		Array.isArray(data.entries) &&
		data.entries.every(isValidDecisionHistoryEntry)
	);
}

/**
 * Pure filter that returns a new array without mutating source entries.
 */
export function filterEntriesByPeriod(
	entries: readonly DecisionHistoryEntry[],
	periodKey: string
): DecisionHistoryEntry[] {
	if (!periodKey || periodKey === 'semua') {
		return [...entries];
	}
	return entries.filter((entry) => entry.periodKey === periodKey);
}

export function findExactRevision(
	entries: readonly DecisionHistoryEntry[],
	id: string,
	revision: number
): DecisionHistoryEntry | null {
	return entries.find((entry) => entry.id === id && entry.revision === revision) ?? null;
}
