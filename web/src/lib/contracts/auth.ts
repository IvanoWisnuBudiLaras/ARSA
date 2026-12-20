export type AuthMode = 'masuk' | 'daftar';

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
}
