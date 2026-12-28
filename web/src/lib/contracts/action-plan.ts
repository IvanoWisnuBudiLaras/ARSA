export type PlanReviewStatus = 'siap-ditinjau' | 'perlu-tinjau-ulang' | 'belum-lengkap';

export interface PlanInitialCondition {
	openingCash: number;
	fixedCost: number;
	reserveLimit: number;
	ingredientCostPerUnit: number;
	baselinePrice: number;
	baselineVolume: number;
	baselineEndingCash: number;
}

export interface PlanStepItem {
	order: number;
	title: string;
	owner: string;
	dueLabel: string;
}

export interface RejectedAlternative {
	id: string;
	title: string;
	projectedCash: number;
	reason: string;
}

export interface ActionPlanDraft {
	planId: string;
	businessId: string;
	businessName: string;
	periodLabel: string;
	revision: number;
	deadlineLabel: string;
	problemSummary: string;
	recoveryGoal: string;
	initialCondition: PlanInitialCondition;
	proposedPrice: number;
	proposedVolume: number;
	actionCost: number | null;
	riskScenario: {
		label: string;
		volume: number;
		note: string;
	};
	steps: PlanStepItem[];
	assumptions: string[];
	simulationRef: {
		simulationId: string;
		label: string;
		href: string;
	};
	rejectedAlternatives: RejectedAlternative[];
	reviewStatus: PlanReviewStatus;
}

export interface ActionPlanProjection {
	endingCash: number | null;
	benefitVsBaseline: number | null;
	reserveDelta: number | null;
	riskEndingCash: number | null;
	riskReserveDelta: number | null;
	costKnown: boolean;
	meetsReserve: boolean;
	assumptionsChanged: boolean;
	effectiveStatus: PlanReviewStatus;
	statusNote: string;
}

export interface ActionPlanLoadResult {
	ok: boolean;
	empty?: boolean;
	errorMessage?: string;
	plan?: ActionPlanDraft;
}

export interface ActionPlanAdapter {
	loadCurrentPlan(businessId: string, planId?: string): Promise<ActionPlanLoadResult>;
}
