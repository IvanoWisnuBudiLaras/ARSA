export type DecisionApprovalStatus = 'draf' | 'ditolak' | 'disetujui';

export type DecisionExecutionStatus = 'belum_dijalankan' | 'berjalan' | 'selesai';

export interface DecisionAssumption {
	label: string;
	value: string;
}

export interface DecisionHistoryEntry {
	id: string;
	revision: number;
	periodKey: string;
	periodLabel: string;
	title: string;
	summary: string;
	decidedAt: string;
	approvalStatus: DecisionApprovalStatus;
	executionStatus: DecisionExecutionStatus;
	projectedClosingCash: number;
	reserveLimit: number;
	assumptions: DecisionAssumption[];
}

export interface DecisionPeriodOption {
	key: string;
	label: string;
}

export interface DecisionHistorySnapshot {
	businessId: string;
	businessName: string;
	periods: DecisionPeriodOption[];
	entries: DecisionHistoryEntry[];
}

export interface DecisionHistoryAdapter {
	loadHistory(signal?: AbortSignal): Promise<DecisionHistorySnapshot>;
}
