export type ExecutionStatus =
	| 'waiting'
	| 'running'
	| 'needs_input'
	| 'awaiting_approval'
	| 'completed'
	| 'failed'
	| 'cancelled';

export interface ExecutionProgressEvent {
	runId: string;
	businessId: string;
	sequence: number;
	status: ExecutionStatus;
	headline: string;
	activities: string[];
	persistedConfirmation: boolean;
	errorSummary?: string;
	updatedAt: string;
}

export interface ExecutionProgressState {
	runId: string;
	businessId: string;
	sequence: number;
	status: ExecutionStatus;
	headline: string;
	activities: string[];
	persistedConfirmation: boolean;
	uncertainResult: boolean;
	errorSummary?: string;
	updatedAt: string;
}

export interface ExecutionProgressFetchResult {
	ok: boolean;
	disconnected?: boolean;
	empty?: boolean;
	errorMessage?: string;
	event?: ExecutionProgressEvent;
}

export interface ExecutionProgressAdapter {
	fetchStatus(businessId: string, runId?: string): Promise<ExecutionProgressFetchResult>;
}
