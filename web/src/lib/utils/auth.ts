import type { NavSection } from '@/lib/contracts/decision';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_TIME_REGEX =
	/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/;

export function isValidEmail(raw: string): boolean {
	const email = raw.trim();
	if (email.length === 0 || email.length > 254) return false;
	if (email.includes('..')) return false;
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidAuthCode(raw: string): boolean {
	const trimmed = raw.trim();
	return trimmed.length > 0 && trimmed.length <= 2000;
}

export function isValidUuid(raw: unknown): raw is string {
	return typeof raw === 'string' && UUID_REGEX.test(raw);
}

export function isValidDateTime(raw: unknown): raw is string {
	if (typeof raw !== 'string') return false;
	const match = DATE_TIME_REGEX.exec(raw);
	if (!match) return false;

	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const hour = Number(match[4]);
	const minute = Number(match[5]);
	const second = Number(match[6]);
	if (month < 1 || month > 12 || day < 1 || day > 31) return false;
	if (hour > 23 || minute > 59 || second > 59) return false;

	const tz = match[7];
	if (tz !== 'Z') {
		const offsetHour = Number(match[9]);
		const offsetMinute = Number(match[10]);
		if (offsetHour > 23 || offsetMinute > 59) return false;
	}

	const utc = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
	if (
		utc.getUTCFullYear() !== year ||
		utc.getUTCMonth() !== month - 1 ||
		utc.getUTCDate() !== day ||
		utc.getUTCHours() !== hour ||
		utc.getUTCMinutes() !== minute ||
		utc.getUTCSeconds() !== second
	) {
		return false;
	}

	return Number.isFinite(Date.parse(raw));
}

/**
 * A session is usable only strictly before its expiry instant. Keeping this
 * boundary check in one place makes initial loading and post-verification
 * confirmation behave identically.
 */
export function isSessionActive(expiresAt: unknown, now: Date = new Date()): boolean {
	if (!isValidDateTime(expiresAt)) return false;
	const nowMs = now.getTime();
	const expiryMs = Date.parse(expiresAt);
	return Number.isFinite(nowMs) && Number.isFinite(expiryMs) && nowMs < expiryMs;
}

export function isValidCsrfToken(raw: unknown): raw is string {
	return (
		typeof raw === 'string' &&
		raw.length >= 1 &&
		raw.length <= 2000 &&
		raw.trim().length >= 1
	);
}

export function generateUuid(): string {
	if (typeof crypto !== 'undefined') {
		if (typeof crypto.randomUUID === 'function') {
			return crypto.randomUUID();
		}
		if (typeof crypto.getRandomValues === 'function') {
			const bytes = new Uint8Array(16);
			crypto.getRandomValues(bytes);
			bytes[6] = (bytes[6] & 0x0f) | 0x40;
			bytes[8] = (bytes[8] & 0x3f) | 0x80;
			const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
			return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
		}
	}
	throw new Error('CRYPTO_UNAVAILABLE');
}

export function resolveApiBaseUrl(raw?: string, enforceHttps = true): string {
	const value = raw?.trim() ?? '';
	if (value === '') return '/v1';

	if (value.startsWith('/')) {
		if (value.startsWith('//') || /[\s?#\\]/.test(value)) {
			throw new Error('INVALID_API_BASE_URL');
		}
		const normalized = value.replace(/\/+$/, '');
		return normalized === '' ? '/' : normalized;
	}

	let parsed: URL;
	try {
		parsed = new URL(value);
	} catch {
		throw new Error('INVALID_API_BASE_URL');
	}

	const isLocalHttp =
		!enforceHttps &&
		parsed.protocol === 'http:' &&
		(parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');

	if (parsed.protocol !== 'https:' && !isLocalHttp) {
		throw new Error('INVALID_API_BASE_URL');
	}
	if (parsed.username || parsed.password || parsed.search || parsed.hash) {
		throw new Error('INVALID_API_BASE_URL');
	}

	const pathname = parsed.pathname.replace(/\/+$/, '');
	if (!pathname.endsWith('/v1')) {
		throw new Error('INVALID_API_BASE_URL');
	}

	return `${parsed.origin}${pathname}`;
}

export function getActiveNavSection(pathname: string): NavSection | null {
	const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
	if (normalized === '/' || normalized === '/usaha' || normalized.startsWith('/usaha/')) {
		return 'usaha';
	}
	if (normalized === '/risiko' || normalized.startsWith('/risiko/')) {
		return 'risiko';
	}
	if (normalized === '/rencana' || normalized.startsWith('/rencana/')) {
		return 'rencana';
	}
	return null;
}
