import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	getActiveNavigation,
	sanitizeInternalHref,
	validateDraftPortions
} from '$lib/utils/navigation';

interface BusinessFixture {
	id: string;
	name: string;
	actors: Array<{ id: string; role: string }>;
}

interface NavigationScenario {
	id: string;
	start: string;
	draft?: { porsi: string };
	navigation?: string[];
	expectedDraft?: { porsi: string };
	viewports?: number[];
	expectedActiveSection?: string;
	expectedHeading?: string;
	recoveryHref?: string;
}

const fixtureDir = path.resolve(process.cwd(), '../tests/fixtures/core-03');
const businesses = JSON.parse(
	readFileSync(path.join(fixtureDir, 'businesses.json'), 'utf8')
) as { businesses: BusinessFixture[] };
const scenarios = (
	JSON.parse(readFileSync(path.join(fixtureDir, 'scenarios.json'), 'utf8')) as {
		scenarios: NavigationScenario[];
	}
).scenarios;

describe('Navigasi CORE-03', () => {
	it('memisahkan dua usaha sintetis dengan peran pemilik dan pencatat', () => {
		expect(businesses.businesses).toHaveLength(2);
		expect(businesses.businesses[0].id).not.toBe(businesses.businesses[1].id);
		for (const business of businesses.businesses) {
			expect(business.actors.map(({ role }) => role)).toEqual(
				expect.arrayContaining(['pemilik', 'pencatat'])
			);
		}
	});

	it('menyiapkan jalur kembali dengan draf 100 porsi pada 320 dan 768 piksel', () => {
		const scenario = scenarios.find(
			(item) => item.id === 'draft-porsi-kembali-dari-risiko'
		);
		expect(scenario?.draft?.porsi).toBe('100');
		expect(scenario?.navigation).toEqual(['/risiko', '/simulasi']);
		expect(scenario?.expectedDraft).toEqual({ porsi: '100' });
		expect(scenario?.viewports).toEqual([320, 768]);
		expect(getActiveNavigation('/simulasi')).toBe('risiko');
		expect(getActiveNavigation('/risiko')).toBe('risiko');
	});

	it('menandai bagian navigasi aktif secara akurat di rute utama, trailing slash, dan query/hash', () => {
		expect(getActiveNavigation('/')).toBe('usaha');
		expect(getActiveNavigation('/risiko')).toBe('risiko');
		expect(getActiveNavigation('/risiko/')).toBe('risiko');
		expect(getActiveNavigation('/simulasi')).toBe('risiko');
		expect(getActiveNavigation('/simulasi/')).toBe('risiko');
		expect(getActiveNavigation('/simulasi?porsi=100#jumlah-porsi')).toBe('risiko');
		expect(getActiveNavigation('/rencana')).toBe('rencana');
		expect(getActiveNavigation('/rencana/')).toBe('rencana');
	});

	it('tidak menandai tautan aktif pada rute tidak tersedia atau prefiks palsu', () => {
		expect(getActiveNavigation('/halaman-tidak-tersedia')).toBeNull();
		expect(getActiveNavigation('/_not-found')).toBeNull();
		expect(getActiveNavigation('/risiko-lain')).toBeNull();
		expect(getActiveNavigation('/risiko/tidak-ada')).toBeNull();
		expect(getActiveNavigation('/simulasi-lain')).toBeNull();
		expect(getActiveNavigation('/rencana-baru')).toBeNull();
		expect(getActiveNavigation('//evil.com')).toBeNull();
		expect(getActiveNavigation('///')).toBeNull();
		expect(getActiveNavigation('')).toBeNull();
		expect(getActiveNavigation('risiko')).toBeNull();
		expect(getActiveNavigation('https://evil.com/risiko')).toBeNull();
	});

	it('menjaga sanitasi tautan internal dari skema berbahaya dan open redirect', () => {
		expect(sanitizeInternalHref('/')).toBe('/');
		expect(sanitizeInternalHref('/risiko')).toBe('/risiko');
		expect(sanitizeInternalHref('/simulasi?porsi=100#jumlah-porsi')).toBe(
			'/simulasi?porsi=100#jumlah-porsi'
		);
		expect(sanitizeInternalHref('#mulai-usaha')).toBe('#mulai-usaha');

		for (const unsafe of [
			undefined,
			'',
			'   ',
			'#',
			'#ada spasi',
			'javascript:alert(1)',
			' javascript:alert(1)',
			'java\tscript:alert(1)',
			'data:text/html,<script>alert(1)</script>',
			'vbscript:msgbox(1)',
			'//evil.com',
			'//evil.com/risiko',
			'/\\evil.com',
			'\\evil.com',
			'https://evil.com',
			'risiko',
			'/risiko\nfoo'
		]) {
			expect(sanitizeInternalHref(unsafe), `harus menolak ${String(unsafe)}`).toBeNull();
		}
	});

	it('memvalidasi draf jumlah porsi tanpa mengubah kosong menjadi nol', () => {
		expect(validateDraftPortions('')).toEqual({ valid: true, value: null, error: null });
		expect(validateDraftPortions('0')).toEqual({ valid: true, value: 0, error: null });
		expect(validateDraftPortions('100')).toEqual({ valid: true, value: 100, error: null });

		for (const invalid of ['-1', '1.5', '1e3', '9007199254740992', 'abc', ' 100 ']) {
			const result = validateDraftPortions(invalid);
			expect(result.valid, `harus menolak ${invalid}`).toBe(false);
			expect(result.value).toBeNull();
			expect(result.error).toBeTruthy();
		}
	});

	it('memberi rute pemulihan untuk alamat yang tidak tersedia', () => {
		const scenario = scenarios.find((item) => item.id === 'alamat-tidak-tersedia');
		expect(scenario?.expectedHeading).toBe('Halaman ini tidak tersedia');
		expect(scenario?.recoveryHref).toBe('/');
		expect(sanitizeInternalHref(scenario?.recoveryHref)).toBe('/');
	});
});
