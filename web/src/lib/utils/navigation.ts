import type { NavSection } from '@/lib/contracts/decision';

const CONTROL_OR_BACKSLASH = /[\u0000-\u001f\u007f\\]/;
const NON_NEGATIVE_INTEGER = /^\d+$/;

export function getActiveNavigation(pathname: string): NavSection | null {
	if (!pathname || CONTROL_OR_BACKSLASH.test(pathname)) return null;
	const pathOnly = pathname.split(/[?#]/, 1)[0];
	if (!pathOnly.startsWith('/')) return null;

	const normalized = pathOnly.length > 1 ? pathOnly.replace(/\/+$/, '') : pathOnly;
	if (normalized === '') return null;
	if (normalized === '/') return 'usaha';
	if (normalized === '/risiko' || normalized === '/simulasi') return 'risiko';
	if (normalized === '/rencana') return 'rencana';
	return null;
}

export function sanitizeInternalHref(href: string | undefined): string | null {
	if (!href || CONTROL_OR_BACKSLASH.test(href)) return null;
	if (href.startsWith('#')) {
		return /^#[^\s]+$/.test(href) ? href : null;
	}
	if (!href.startsWith('/') || href.startsWith('//')) return null;
	try {
		const parsed = new URL(href, 'http://arsa.local');
		if (parsed.origin !== 'http://arsa.local') return null;
		return `${parsed.pathname}${parsed.search}${parsed.hash}`;
	} catch {
		return null;
	}
}

export interface DraftPortionsValidation {
	valid: boolean;
	value: number | null;
	error: string | null;
}

export function validateDraftPortions(raw: string): DraftPortionsValidation {
	if (raw === '') {
		return { valid: true, value: null, error: null };
	}
	if (!NON_NEGATIVE_INTEGER.test(raw)) {
		return {
			valid: false,
			value: null,
			error: 'Gunakan jumlah porsi utuh mulai dari nol, tanpa titik, koma, atau tanda minus.'
		};
	}
	const parsed = Number(raw);
	if (!Number.isSafeInteger(parsed)) {
		return {
			valid: false,
			value: null,
			error: 'Jumlah porsi terlalu besar untuk dihitung aman. Periksa kembali isian Anda.'
		};
	}
	return { valid: true, value: parsed, error: null };
}
