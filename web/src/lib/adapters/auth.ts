import type {
	AuthApiError,
	AuthChallenge,
	AuthIdempotentRequestOptions,
	AuthRequestOptions,
	AuthSession,
	SignOutResult
} from '@/lib/contracts/auth';
import {
	generateUuid,
	isValidCsrfToken,
	isValidDateTime,
	isValidUuid,
	resolveApiBaseUrl
} from '@/lib/utils/auth';

export type {
	AuthApiError,
	AuthChallenge,
	AuthIdempotentRequestOptions,
	AuthRequestOptions,
	AuthSession,
	SignOutResult
};

export const AUTH_REQUEST_TIMEOUT_MS = 10_000;

const GENERIC_ERROR_MESSAGE =
	'Permintaan belum dapat diproses. Periksa sambungan lalu coba lagi.';
const NETWORK_ERROR_MESSAGE =
	'Sambungan ke layanan terputus. Periksa koneksi internet Anda lalu coba lagi.';
const TIMEOUT_ERROR_MESSAGE =
	'Permintaan melebihi batas waktu. Periksa koneksi Anda lalu coba lagi.';
const INVALID_RESPONSE_MESSAGE =
	'Respons layanan tidak dapat dibaca dengan aman. Coba lagi beberapa saat lagi.';
const CONFIG_ERROR_MESSAGE =
	'Konfigurasi layanan autentikasi belum valid. Hubungi pengelola aplikasi.';

const CHALLENGE_ALLOWED_KEYS = new Set(['challenge_id', 'expires_at']);
const SESSION_ALLOWED_KEYS = new Set(['user_id', 'expires_at', 'csrf_token']);

type AuthOperation = 'challenge' | 'verify' | 'session' | 'signout';

function getApiBaseUrl(): string {
	try {
		return resolveApiBaseUrl(
			process.env.NEXT_PUBLIC_API_BASE_URL,
			process.env.NODE_ENV === 'production'
		);
	} catch {
		throw createAuthError('CONFIG_ERROR');
	}
}

export function isAuthApiError(error: unknown): error is AuthApiError {
	return (
		typeof error === 'object' &&
		error !== null &&
		'code' in error &&
		typeof (error as AuthApiError).code === 'string' &&
		'message' in error &&
		typeof (error as AuthApiError).message === 'string' &&
		'requestId' in error &&
		typeof (error as AuthApiError).requestId === 'string'
	);
}

export function isUncertainAuthError(code: string, status?: number): boolean {
	if (typeof status === 'number' && status >= 500 && status <= 599) {
		return true;
	}
	if (
		code === 'NETWORK_ERROR' ||
		code === 'TIMEOUT' ||
		code === 'INVALID_RESPONSE' ||
		code === 'IDEMPOTENCY_IN_PROGRESS' ||
		code === 'SERVER_ERROR'
	) {
		return true;
	}
	return /^HTTP_5\d\d$/.test(code);
}

export function mapAuthErrorMessage(
	code: string,
	status?: number,
	retryAfterSeconds?: number,
	operation?: AuthOperation
): string {
	switch (code) {
		case 'CONFIG_ERROR':
			return CONFIG_ERROR_MESSAGE;
		case 'NETWORK_ERROR':
			return NETWORK_ERROR_MESSAGE;
		case 'TIMEOUT':
			return TIMEOUT_ERROR_MESSAGE;
		case 'INVALID_RESPONSE':
			return INVALID_RESPONSE_MESSAGE;
		case 'ABORTED':
			return 'Permintaan dibatalkan.';
		case 'CRYPTO_UNAVAILABLE':
			return 'Peramban belum mendukung pembuatan permintaan aman. Gunakan peramban versi terbaru.';
		case 'CODE_EXPIRED':
			return 'Kode sekali pakai sudah kedaluwarsa. Minta kode baru untuk melanjutkan.';
		case 'CODE_INVALID':
			return 'Kode sekali pakai tidak cocok. Periksa kembali kode Anda lalu coba lagi.';
		case 'UNAUTHENTICATED':
		case 'HTTP_401':
			return 'Sesi berakhir. Masuk kembali dengan alamat email Anda.';
		case 'IDEMPOTENCY_IN_PROGRESS':
			return 'Permintaan sebelumnya masih diproses. Tunggu sebentar lalu coba lagi.';
		case 'IDEMPOTENCY_CONFLICT':
			return 'Permintaan sebelumnya tidak cocok dengan isian baru. Ulangi permintaan Anda.';
		case 'CSRF_INVALID':
		case 'ORIGIN_DENIED':
		case 'HTTP_403':
			if (operation === 'signout') {
				return 'Sesi di peramban tampak berubah sehingga pencabutan sesi sebelumnya tidak dapat dipastikan. Periksa sesi aktif sebelum keluar lagi.';
			}
			return 'Permintaan ditolak demi keamanan. Muat ulang halaman lalu coba lagi.';
		case 'HTTP_429':
		case 'RATE_LIMITED':
			if (typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0) {
				return `Terlalu banyak permintaan. Coba lagi dalam ${retryAfterSeconds} detik.`;
			}
			return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.';
		case 'HTTP_503':
		case 'SERVICE_UNAVAILABLE':
			return 'Layanan autentikasi sedang tidak tersedia. Coba lagi beberapa saat lagi.';
		case 'HTTP_422':
			if (operation === 'verify') {
				return 'Kode belum dapat diverifikasi. Periksa kembali kode Anda lalu coba lagi.';
			}
			if (operation === 'challenge') {
				return 'Alamat email belum dapat diproses. Periksa kembali alamat Anda lalu coba lagi.';
			}
			return 'Isian belum dapat diproses. Periksa kembali lalu coba lagi.';
		default:
			if (typeof status === 'number' && status >= 500) {
				return 'Layanan autentikasi sedang bermasalah. Coba lagi beberapa saat lagi.';
			}
			return GENERIC_ERROR_MESSAGE;
	}
}

export function normalizeAuthError(error: unknown, operation?: AuthOperation): AuthApiError {
	if (isAuthApiError(error)) {
		return {
			...error,
			message: mapAuthErrorMessage(error.code, error.status, error.retryAfterSeconds, operation)
		};
	}
	if (error instanceof Error && error.message === 'CRYPTO_UNAVAILABLE') {
		return createAuthError('CRYPTO_UNAVAILABLE', { operation });
	}
	if (typeof error === 'object' && error !== null && 'name' in error && (error as { name?: unknown }).name === 'AbortError') {
		return createAuthError('ABORTED', { operation });
	}
	return createAuthError('NETWORK_ERROR', { operation });
}

function createAuthError(
	code: string,
	options?: {
		status?: number;
		requestId?: string;
		field?: string;
		retryAfterSeconds?: number;
		operation?: AuthOperation;
	}
): AuthApiError {
	return {
		code,
		message: mapAuthErrorMessage(code, options?.status, options?.retryAfterSeconds, options?.operation),
		requestId: options?.requestId && isValidUuid(options.requestId) ? options.requestId : '',
		field: options?.field,
		status: options?.status,
		retryAfterSeconds: options?.retryAfterSeconds
	};
}

function parseRetryAfterSeconds(header: string | null): number | undefined {
	if (!header) return undefined;
	const trimmed = header.trim();
	if (!/^\d+$/.test(trimmed)) return undefined;
	const parsed = Number(trimmed);
	return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

function isJsonContentType(response: Response): boolean {
	const raw = response.headers.get('content-type') ?? '';
	const mediaType = raw.split(';')[0]?.trim().toLowerCase() ?? '';
	return mediaType === 'application/json';
}

function parseJsonObject(rawText: string): Record<string, unknown> | null {
	if (rawText.trim() === '') return null;
	let parsed: unknown;
	try {
		parsed = JSON.parse(rawText);
	} catch {
		return null;
	}
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
	return parsed as Record<string, unknown>;
}

function hasOnlyKeys(body: Record<string, unknown>, allowed: Set<string>): boolean {
	for (const key of Object.keys(body)) {
		if (!allowed.has(key)) return false;
	}
	return true;
}

function errorFromResponse(
	rawText: string,
	response: Response,
	operation: AuthOperation
): AuthApiError {
	const body = isJsonContentType(response) ? parseJsonObject(rawText) : null;
	const code =
		body && typeof body.code === 'string' && body.code.trim().length > 0 && body.code.length <= 128
			? body.code
			: `HTTP_${response.status}`;
	const requestId = body && isValidUuid(body.request_id) ? body.request_id : '';
	const field = body && typeof body.field === 'string' ? body.field : undefined;
	const retryAfterSeconds =
		response.status === 429 ? parseRetryAfterSeconds(response.headers.get('retry-after')) : undefined;

	return createAuthError(code, {
		status: response.status,
		requestId,
		field,
		retryAfterSeconds,
		operation
	});
}

function validateChallengePayload(rawText: string, response: Response): AuthChallenge {
	if (!isJsonContentType(response)) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation: 'challenge' });
	}
	const body = parseJsonObject(rawText);
	if (!body || !hasOnlyKeys(body, CHALLENGE_ALLOWED_KEYS)) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation: 'challenge' });
	}
	if (!isValidUuid(body.challenge_id) || !isValidDateTime(body.expires_at)) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation: 'challenge' });
	}
	return {
		challengeId: body.challenge_id,
		expiresAt: body.expires_at
	};
}

function validateSessionPayload(
	rawText: string,
	response: Response,
	operation: AuthOperation
): AuthSession {
	if (!isJsonContentType(response)) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation });
	}
	const body = parseJsonObject(rawText);
	if (!body || !hasOnlyKeys(body, SESSION_ALLOWED_KEYS)) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation });
	}
	if (
		!isValidUuid(body.user_id) ||
		!isValidDateTime(body.expires_at) ||
		!isValidCsrfToken(body.csrf_token)
	) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation });
	}
	return {
		userId: body.user_id,
		expiresAt: body.expires_at,
		csrfToken: body.csrf_token
	};
}

function resolveIdempotencyKey(candidate?: string): string {
	if (candidate !== undefined) {
		if (!isValidUuid(candidate)) {
			throw createAuthError('CRYPTO_UNAVAILABLE');
		}
		return candidate;
	}
	try {
		return generateUuid();
	} catch {
		throw createAuthError('CRYPTO_UNAVAILABLE');
	}
}

async function fetchTextWithTimeout(
	url: string,
	init: RequestInit,
	operation: AuthOperation,
	options?: AuthRequestOptions
): Promise<{ response: Response; rawText: string }> {
	const timeoutMs = options?.timeoutMs ?? AUTH_REQUEST_TIMEOUT_MS;
	const controller = new AbortController();
	let timedOut = false;

	const externalSignal = options?.signal;
	const onExternalAbort = () => {
		controller.abort(externalSignal?.reason);
	};

	if (externalSignal) {
		if (externalSignal.aborted) {
			throw createAuthError('ABORTED', { operation });
		}
		externalSignal.addEventListener('abort', onExternalAbort, { once: true });
	}

	const timer = setTimeout(() => {
		timedOut = true;
		controller.abort();
	}, timeoutMs);

	try {
		const response = await fetch(url, {
			...init,
			signal: controller.signal
		});
		const rawText = await response.text();
		return { response, rawText };
	} catch (error) {
		if (timedOut) {
			throw createAuthError('TIMEOUT', { operation });
		}
		if (externalSignal?.aborted) {
			throw createAuthError('ABORTED', { operation });
		}
		if (isAuthApiError(error)) {
			throw error;
		}
		throw createAuthError('NETWORK_ERROR', { operation });
	} finally {
		clearTimeout(timer);
		externalSignal?.removeEventListener('abort', onExternalAbort);
	}
}

export async function requestChallenge(
	email: string,
	options?: AuthIdempotentRequestOptions
): Promise<AuthChallenge> {
	const baseUrl = getApiBaseUrl();
	const key = resolveIdempotencyKey(options?.idempotencyKey);
	const { response, rawText } = await fetchTextWithTimeout(
		`${baseUrl}/auth/challenges`,
		{
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Idempotency-Key': key
			},
			credentials: 'include',
			body: JSON.stringify({ email })
		},
		'challenge',
		options
	);
	if (!response.ok) throw errorFromResponse(rawText, response, 'challenge');
	if (response.status !== 202) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation: 'challenge' });
	}
	return validateChallengePayload(rawText, response);
}

export async function verifyChallenge(
	challengeId: string,
	code: string,
	options?: AuthIdempotentRequestOptions
): Promise<AuthSession> {
	const baseUrl = getApiBaseUrl();
	const key = resolveIdempotencyKey(options?.idempotencyKey);
	const { response, rawText } = await fetchTextWithTimeout(
		`${baseUrl}/auth/verify`,
		{
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Idempotency-Key': key
			},
			credentials: 'include',
			body: JSON.stringify({ challenge_id: challengeId, code })
		},
		'verify',
		options
	);
	if (!response.ok) throw errorFromResponse(rawText, response, 'verify');
	if (response.status !== 200) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation: 'verify' });
	}
	return validateSessionPayload(rawText, response, 'verify');
}

export async function getSession(options?: AuthRequestOptions): Promise<AuthSession | null> {
	const baseUrl = getApiBaseUrl();
	const { response, rawText } = await fetchTextWithTimeout(
		`${baseUrl}/session`,
		{
			method: 'GET',
			headers: { Accept: 'application/json' },
			credentials: 'include'
		},
		'session',
		options
	);
	if (response.status === 401) return null;
	if (!response.ok) throw errorFromResponse(rawText, response, 'session');
	if (response.status !== 200) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation: 'session' });
	}
	return validateSessionPayload(rawText, response, 'session');
}

export async function signOut(
	csrfToken: string,
	options?: AuthRequestOptions
): Promise<SignOutResult> {
	const baseUrl = getApiBaseUrl();
	if (!isValidCsrfToken(csrfToken)) {
		throw createAuthError('CSRF_INVALID', { operation: 'signout' });
	}
	const { response, rawText } = await fetchTextWithTimeout(
		`${baseUrl}/session`,
		{
			method: 'DELETE',
			headers: { 'X-CSRF-Token': csrfToken },
			credentials: 'include'
		},
		'signout',
		options
	);
	if (response.status === 401) return 'already_expired';
	if (!response.ok) throw errorFromResponse(rawText, response, 'signout');
	if (response.status !== 204) {
		throw createAuthError('INVALID_RESPONSE', { status: response.status, operation: 'signout' });
	}
	return 'revoked';
}
