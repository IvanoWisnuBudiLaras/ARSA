import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isValidAuthCode, isValidEmail } from '$lib/utils/auth';

interface AuthScenario {
	id: string;
	mode: 'masuk' | 'daftar' | 'keluar';
	action: string;
	email?: string;
	expected: string;
	requests: number;
}

interface AuthBusiness {
	id: string;
	name: string;
	actors: Array<{ id: string; role: string }>;
}

const fixtureDir = path.resolve(process.cwd(), '../tests/fixtures/core-04');
const businesses = JSON.parse(
	readFileSync(path.join(fixtureDir, 'businesses.json'), 'utf8')
) as { businesses: AuthBusiness[] };
const scenarioFixture = JSON.parse(
	readFileSync(path.join(fixtureDir, 'scenarios.json'), 'utf8')
) as { scenarios: AuthScenario[] };
const scenarios = scenarioFixture.scenarios;

describe('Kontrak UI autentikasi CORE-04', () => {
	it('menyediakan dua usaha sintetis terpisah', () => {
		expect(businesses.businesses.map((business) => business.name)).toEqual([
			'Warung Nasi',
			'Kedai Kopi'
		]);
		expect(businesses.businesses[0].id).not.toBe(businesses.businesses[1].id);
		for (const business of businesses.businesses) {
			expect(business.actors.map((actor) => actor.role)).toContain('pemilik');
			expect(business.actors.map((actor) => actor.role)).toContain('pencatat');
		}
	});

	it('menolak alamat kosong dan format salah sebelum mengirim permintaan', () => {
		const invalid = scenarios.filter((scenario) =>
			['daftar-alamat-kosong', 'masuk-format-salah'].includes(scenario.id)
		);
		for (const scenario of invalid) {
			expect(isValidEmail(scenario.email ?? '')).toBe(false);
			expect(scenario.requests).toBe(0);
			expect(scenario.expected).toBe('focus-email');
		}
	});

	it('mengizinkan alamat sintetik dan kode sekali pakai yang tidak kosong', () => {
		expect(isValidEmail('pemilik@example.invalid')).toBe(true);
		expect(isValidAuthCode('123456')).toBe(true);
		expect(isValidAuthCode('')).toBe(false);
	});

	it('menyiapkan skenario pengiriman ganda dan sesi kedaluwarsa', () => {
		const double = scenarios.find((scenario) => scenario.id === 'masuk-kirim-dua-kali');
		expect(double?.requests).toBe(1);
		expect(double?.expected).toBe('one-request');

		const expired = scenarios.find((scenario) => scenario.id === 'kode-kedaluwarsa');
		expect(expired?.expected).toBe('redirect-masuk');

		const logout = scenarios.find((scenario) => scenario.id === 'keluar-sesi');
		expect(logout?.requests).toBe(1);
		expect(logout?.expected).toBe('redirect-masuk');
	});
});
