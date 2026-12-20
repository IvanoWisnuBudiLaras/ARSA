const apiBaseUrl =
	process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') || '/v1';

function idempotencyKey(): string {
	if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
	return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
	const body = await response.json().catch(() => ({}));
	return body && typeof body === 'object' ? body as Record<string, unknown> : {};
}

function errorFromResponse(body: Record<string, unknown>, status: number): AuthApiError {
	const field = typeof body.field === 'string' ? body.field : undefined;
	return {
		code: typeof body.code === 'string' ? body.code : `HTTP_${status}`,
		message:
			typeof body.message === 'string'
				? body.message
				: 'Permintaan belum dapat diproses. Periksa sambungan lalu coba lagi.',
		requestId: typeof body.request_id === 'string' ? body.request_id : '',
		field
	};
}

export interface AuthApiError {
	code: string;
	message: string;
	requestId: string;
	field?: string;
}

export interface AuthChallenge {
	challengeId: string;
	expiresAt: string;
}

export interface AuthSession {
	userId: string;
	expiresAt: string;
	csrfToken: string;
}

export async function requestChallenge(email: string): Promise<AuthChallenge> {
	const response = await fetch(`${apiBaseUrl}/auth/challenges`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Idempotency-Key': idempotencyKey()
		},
		credentials: 'include',
		body: JSON.stringify({ email })
	});
	const body = await readJson(response);
	if (!response.ok) throw errorFromResponse(body, response.status);

	return {
		challengeId: typeof body.challenge_id === 'string' ? body.challenge_id : '',
		expiresAt: typeof body.expires_at === 'string' ? body.expires_at : ''
	};
}

export async function verifyChallenge(challengeId: string, code: string): Promise<AuthSession> {
	const response = await fetch(`${apiBaseUrl}/auth/verify`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Idempotency-Key': idempotencyKey()
		},
		credentials: 'include',
		body: JSON.stringify({ challenge_id: challengeId, code })
	});
	const body = await readJson(response);
	if (!response.ok) throw errorFromResponse(body, response.status);

	return {
		userId: typeof body.user_id === 'string' ? body.user_id : '',
		expiresAt: typeof body.expires_at === 'string' ? body.expires_at : '',
		csrfToken: typeof body.csrf_token === 'string' ? body.csrf_token : ''
	};
}

export async function getSession(): Promise<AuthSession | null> {
	const response = await fetch(`${apiBaseUrl}/session`, {
		method: 'GET',
		headers: { Accept: 'application/json' },
		credentials: 'include'
	});
	if (response.status === 401) return null;
	const body = await readJson(response);
	if (!response.ok) throw errorFromResponse(body, response.status);
	return {
		userId: typeof body.user_id === 'string' ? body.user_id : '',
		expiresAt: typeof body.expires_at === 'string' ? body.expires_at : '',
		csrfToken: typeof body.csrf_token === 'string' ? body.csrf_token : ''
	};
}

export async function signOut(csrfToken: string): Promise<void> {
	const response = await fetch(`${apiBaseUrl}/session`, {
		method: 'DELETE',
		headers: { 'X-CSRF-Token': csrfToken },
		credentials: 'include'
	});
	if (!response.ok) {
		const body = await readJson(response);
		throw errorFromResponse(body, response.status);
	}
}
