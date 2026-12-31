import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from 'next/constants';

function assertValidPublicApiBaseUrl(raw?: string): void {
	const value = raw?.trim() ?? '';
	if (value === '') return;

	if (value.startsWith('/')) {
		if (value.startsWith('//') || /[\s?#\\]/.test(value)) {
			throw new Error(
				'NEXT_PUBLIC_API_BASE_URL relatif harus berupa jalur satu origin yang valid.'
			);
		}
		return;
	}

	let parsed: URL;
	try {
		parsed = new URL(value);
	} catch {
		throw new Error('NEXT_PUBLIC_API_BASE_URL harus berupa URL HTTPS atau jalur relatif.');
	}

	if (parsed.protocol !== 'https:') {
		throw new Error('NEXT_PUBLIC_API_BASE_URL absolut wajib menggunakan HTTPS.');
	}
	if (parsed.username || parsed.password || parsed.search || parsed.hash) {
		throw new Error(
			'NEXT_PUBLIC_API_BASE_URL tidak boleh memuat kredensial, query, atau fragment.'
		);
	}
	const pathname = parsed.pathname.replace(/\/+$/, '');
	if (!pathname.endsWith('/v1')) {
		throw new Error('NEXT_PUBLIC_API_BASE_URL absolut wajib menyertakan jalur /v1.');
	}
}

export default function config(phase: string): NextConfig {
	if (phase === PHASE_PRODUCTION_BUILD || phase === PHASE_PRODUCTION_SERVER) {
		assertValidPublicApiBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL);
	}

	return {
		output: 'export',
		images: {
			unoptimized: true
		}
	};
}
