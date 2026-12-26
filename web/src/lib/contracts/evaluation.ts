export interface RecommendationEvaluationContext {
	planId: string;
	businessName: string;
	periodId: string;
	periodLabel: string;
	projectedCash: number;
}

export interface EvaluationSubmission {
	planId: string;
	periodId: string;
	executionStatus: 'completed';
	actualCash: number;
	projectedCash: number;
	variance: number;
	useForRecommendations: boolean;
}

export interface EvaluationAdapter {
	getContext: () => Promise<RecommendationEvaluationContext | null>;
	saveOutcome: (submission: EvaluationSubmission) => Promise<void>;
}
