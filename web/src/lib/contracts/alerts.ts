import type { StatusKind, ViewState } from '@/lib/contracts/decision';

export type EarlyWarningStatus = 'aktif' | 'selesai' | 'tidak-tersedia';

export interface EarlyWarningItem {
	id: string;
	dedupeKey?: string;
	businessId: string;
	riskId: string;
	title: string;
	summary: string;
	periodLabel: string;
	/** Selisih kas terhadap batas aman (negatif berarti kekurangan, mis. -30000). */
	shortfallAmount?: number | null;
	status: EarlyWarningStatus;
	read: boolean;
	riskAvailable: boolean;
	riskHref?: string;
	detectedAtLabel?: string;
	updatedAt: string;
}

export interface RiskDetailSummary {
	id: string;
	title: string;
	periodLabel: string;
	projectedCash: number;
	reserveLimit: number;
	shortfallAmount: number | null;
	status: StatusKind;
	cause: string;
	nextStepLabel?: string;
	sourceLabel?: string;
}

export interface EarlyWarningViewData {
	state: ViewState;
	alerts: EarlyWarningItem[];
	risks?: RiskDetailSummary[];
	emptyMessage?: string;
	emptyActionHref?: string;
	emptyActionLabel?: string;
	errorMessage?: string;
}

export interface DeduplicatedEarlyWarning {
	key: string;
	alert: EarlyWarningItem;
	occurrences: number;
	memberIds: string[];
}
