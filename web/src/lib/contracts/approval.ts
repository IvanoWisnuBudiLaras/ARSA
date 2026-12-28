export type ActorRole = 'pemilik' | 'pencatat' | 'pengelola';

export type DecisionChoice = 'approve' | 'reject';

export type DecisionExecutionState = 'unreported' | 'not_applicable' | 'executed' | 'not_executed';

export interface ApprovalCandidate {
	planId: string;
	businessId: string;
	businessName: string;
	periodLabel: string;
	revision: number;
	parameterHash: string;
	expiresAt: string;
	actorRole: ActorRole;
	actorName: string;
	decisionSummary: string;
	parameters: {
		unitPrice: number;
		volume: number;
		projectedCash: number;
		reserveLimit: number;
		actionCost: number | null;
	};
	impactSummary: string;
	sessionValid: boolean;
}

export interface ApprovalEligibility {
	allowed: boolean;
	reasonCode:
		| 'ok'
		| 'role_forbidden'
		| 'expired'
		| 'revision_mismatch'
		| 'session_expired'
		| 'cost_unknown';
	message: string;
}

export interface SubmitDecisionInput {
	businessId: string;
	planId: string;
	revision: number;
	parameterHash: string;
	choice: DecisionChoice;
	idempotencyKey: string;
}

export interface DecisionRecord {
	decisionId: string;
	revision: number;
	choice: DecisionChoice;
	execution: DecisionExecutionState;
}

export interface ApprovalLoadResult {
	ok: boolean;
	empty?: boolean;
	sessionExpired?: boolean;
	errorMessage?: string;
	candidate?: ApprovalCandidate;
}

export interface ApprovalSubmitResult {
	ok: boolean;
	conflict?: boolean;
	expired?: boolean;
	sessionExpired?: boolean;
	forbidden?: boolean;
	errorMessage?: string;
	decision?: DecisionRecord;
}

export interface ApprovalAdapter {
	loadPendingDecision(businessId: string, planId?: string): Promise<ApprovalLoadResult>;
	submitDecision(input: SubmitDecisionInput): Promise<ApprovalSubmitResult>;
}
