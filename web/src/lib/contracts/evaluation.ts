export interface EvaluationContext {
	decisionId: string;
	businessName: string;
	periodStart: string;
	projectedCash: number;
	reserveLimit: number;
}

export type ExecutionStatus = 'executed' | 'not-executed' | '';

export interface EvaluationDraft {
	periodWeek: string;
	executionStatus: ExecutionStatus;
	actualCash: string;
	allowMemory: boolean;
}

export interface EvaluationSubmission {
	decision_id: string;
	period_start: string;
	executed: boolean;
	confirmed: true;
	actual_cash?: number;
	allow_memory: boolean;
}

export interface EvaluationPreview {
	submission: EvaluationSubmission;
	forecastDelta: number | null;
	reserveGap: number | null;
}

export interface EvaluationAdapter {
	saveOutcome: (submission: EvaluationSubmission) => Promise<void>;
}
