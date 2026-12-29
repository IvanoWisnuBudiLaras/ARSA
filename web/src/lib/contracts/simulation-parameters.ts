export interface SimulationParameterValues {
	unitPrice: number;
	volume: number;
	unitMaterialCost: number;
}

export interface SimulationReference {
	openingCash: number;
	fixedCost: number;
	reserveLimit: number;
	unitPrice: number;
	unitMaterialCost: number;
	volume: number;
	closingCash: number;
	reserveGap: number;
}

export interface SimulationRiskSummary {
	title: string;
	summary: string;
	unitPrice: number;
	unitMaterialCost: number;
	volume: number;
	closingCash: number;
	reserveGap: number;
}

export interface SimulationParameterContext {
	businessName: string;
	periodLabel: string;
	currency: 'IDR';
	baseline: SimulationReference;
	risk: SimulationRiskSummary;
	initialParameters: SimulationParameterValues;
}

export interface SimulationParameterResult {
	parameters: SimulationParameterValues;
	revenue: number;
	materialTotal: number;
	fixedCost: number;
	closingCash: number;
	reserveGap: number;
	deltaFromRisk: number;
	deltaFromBaseline: number;
}

export type SimulationParameterField = keyof SimulationParameterValues;

export interface SimulationParameterInputDraft {
	unitPrice: string;
	volume: string;
	unitMaterialCost: string;
}

export type SimulationParameterErrors = Partial<Record<SimulationParameterField, string>>;

export interface SimulationParameterAdapter {
	loadContext(signal?: AbortSignal): Promise<SimulationParameterContext>;
	recalculate(
		parameters: SimulationParameterValues,
		signal?: AbortSignal
	): Promise<SimulationParameterResult>;
}
