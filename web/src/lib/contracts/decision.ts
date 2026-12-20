export type NavSection = 'usaha' | 'risiko' | 'rencana';

export type StatusKind = 'stabil' | 'waspada' | 'kritis' | 'belum-lengkap';

export type ViewState = 'ready' | 'loading' | 'empty' | 'error';

export interface DecisionSummaryData {
	state: ViewState;
	businessName?: string;
	periodLabel?: string;
	headline?: string;
	projectedCash?: number;
	reserveLimit?: number;
	baselineCash?: number;
	cause?: string;
	confidenceLabel?: string;
	primaryActionLabel?: string;
	primaryActionHref?: string;
	missingFieldLabel?: string;
	missingFieldHref?: string;
	errorMessage?: string;
}

export interface ComputedDecision {
	status: StatusKind;
	statusLabel: string;
	reserveDelta: number | null;
	baselineDelta: number | null;
	headline: string;
}
