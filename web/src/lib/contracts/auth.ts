export type AuthMode = 'masuk' | 'daftar';

export type SessionStatus = 'loading' | 'authenticated' | 'anonymous' | 'unavailable';

export type SignOutResult = 'revoked' | 'already_expired';

export interface AuthChallenge {
	challengeId: string;
	expiresAt: string;
}

export interface AuthSession {
	userId: string;
	expiresAt: string;
	csrfToken: string;
}

export interface AuthApiError {
	code: string;
	message: string;
	requestId: string;
	field?: string;
	status?: number;
	retryAfterSeconds?: number;
}

export interface AuthRequestOptions {
	signal?: AbortSignal;
	timeoutMs?: number;
}

export interface AuthIdempotentRequestOptions extends AuthRequestOptions {
	idempotencyKey?: string;
}
