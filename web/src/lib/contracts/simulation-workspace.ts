import type { StatusKind } from '$lib/contracts/decision';

export interface ProfileVersionSummary {
	version: number;
	isLatest: boolean;
}

export interface ActiveRiskSummary {
	id: string;
	title: string;
	ingredientName: string;
	previousUnitCost: number;
	newUnitCost: number;
	unitLabel: string;
	sourceLabel: string;
	confidenceLabel: string;
	urgency: StatusKind;
	urgencyLabel: string;
}

export interface BaselineCondition {
	label: string;
	closingCash: number;
	reserveGap: number;
	openingCash: number;
	fixedCost: number;
	productLabel: string;
	unitPrice: number;
	unitsSold: number;
}

export interface NoActionCondition {
	label: string;
	closingCash: number;
	reserveGap: number;
	impact: number;
}

export interface SimulationWorkspaceData {
	businessId: string;
	businessName: string;
	periodStart: string;
	periodLabel: string;
	profileVersion: number;
	reserveLimit: number;
	versions: ProfileVersionSummary[];
	risk: ActiveRiskSummary;
	baseline: BaselineCondition;
	noAction: NoActionCondition;
}

export interface WorkspaceResponse {
	state: 'ready' | 'empty';
	workspace?: SimulationWorkspaceData;
	missingFields?: string[];
}

export interface LoadWorkspaceInput {
	businessId: string;
	riskId: string;
	version?: number;
}

export interface SimulationWorkspaceResult {
	ok: boolean;
	response?: WorkspaceResponse;
	errorMessage?: string;
}

export interface SimulationWorkspaceAdapter {
	loadWorkspace(input: LoadWorkspaceInput): Promise<SimulationWorkspaceResult>;
}
