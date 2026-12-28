export type RecoverySectionKind = 'fakta' | 'asumsi' | 'prediksi' | 'rekomendasi';

export type ChatProcessingState = 'idle' | 'sending' | 'cancelled' | 'error' | 'unavailable';

export interface RecoverySection {
	kind: RecoverySectionKind;
	title: string;
	items: string[];
}

export interface RecoveryComparisonRow {
	id: string;
	label: string;
	projectedCash: number;
	reserveDelta: number;
	benefitDelta?: number;
}

export interface RecoverySourceRef {
	id: string;
	label: string;
	href: string;
}

export interface RecoveryAssistantPayload {
	requestId: string;
	businessId: string;
	headline: string;
	sections: RecoverySection[];
	comparison: RecoveryComparisonRow[];
	sources: RecoverySourceRef[];
	nextAction?: {
		label: string;
		href: string;
	};
}

export interface ChatMessage {
	id: string;
	role: 'user' | 'assistant';
	createdAt: string;
	text?: string;
	payload?: RecoveryAssistantPayload;
}

export interface SendRecoveryMessageInput {
	businessId: string;
	message: string;
	requestSeq: number;
	signal?: AbortSignal;
}

export interface RecoveryChatResult {
	ok: boolean;
	unavailable?: boolean;
	errorMessage?: string;
	payload?: RecoveryAssistantPayload;
}

export interface RecoveryChatAdapter {
	sendMessage(input: SendRecoveryMessageInput): Promise<RecoveryChatResult>;
}
