import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getActiveNavigation } from '$lib/utils/navigation';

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

	it('menandai bagian navigasi aktif di semua rute utama', () => {
		expect(getActiveNavigation('/')).toBe('usaha');
		expect(getActiveNavigation('/risiko')).toBe('risiko');
		expect(getActiveNavigation('/rencana')).toBe('rencana');
	});

	it('memberi rute pemulihan untuk alamat yang tidak tersedia', () => {
		const scenario = scenarios.find((item) => item.id === 'alamat-tidak-tersedia');
		expect(scenario?.expectedHeading).toBe('Halaman ini tidak tersedia');
		expect(scenario?.recoveryHref).toBe('/');
	});
});
