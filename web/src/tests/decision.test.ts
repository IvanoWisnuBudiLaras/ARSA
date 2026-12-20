import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	computeDecisionStatus,
	formatRupiah,
	formatRupiahDelta,
	roundHalfAwayFromZero
} from '$lib/utils/format';

interface FixtureScenario {
	id: string;
	businessId: string;
	actorId: string;
	state: 'ready' | 'empty' | 'error' | 'loading';
	headline?: string;
	projectedCash?: number;
	reserveLimit?: number;
	baselineCash?: number;
}

interface FixtureBusiness {
	id: string;
	name: string;
	actors: Array<{ id: string; role: string }>;
}

const fixtureDir = path.resolve(process.cwd(), '../tests/fixtures/core-02');
const businessesData = JSON.parse(readFileSync(path.join(fixtureDir, 'businesses.json'), 'utf8')) as {
	businesses: FixtureBusiness[];
};
const scenariosData = JSON.parse(readFileSync(path.join(fixtureDir, 'scenarios.json'), 'utf8')) as {
	scenarios: FixtureScenario[];
};

describe('Format rupiah dan pembulatan PLD', () => {
	it('memformat rupiah dan tanda perubahan eksplisit', () => {
		expect(formatRupiah(1200000)).toBe('Rp1.200.000');
		expect(formatRupiah(-30000)).toBe('−Rp30.000');
		expect(formatRupiahDelta(-30000)).toBe('−Rp30.000');
		expect(formatRupiahDelta(50000)).toBe('+Rp50.000');
		expect(formatRupiahDelta(0)).toBe('Rp0');
	});

	it('membulatkan nilai tepat setengah menjauh dari nol', () => {
		expect(roundHalfAwayFromZero(0.5)).toBe(1);
		expect(roundHalfAwayFromZero(-0.5)).toBe(-1);
		expect(roundHalfAwayFromZero(1.4)).toBe(1);
		expect(roundHalfAwayFromZero(-1.4)).toBe(-1);
		expect(roundHalfAwayFromZero(Number.MAX_SAFE_INTEGER)).toBe(Number.MAX_SAFE_INTEGER);
		expect(roundHalfAwayFromZero(Number.MIN_SAFE_INTEGER)).toBe(Number.MIN_SAFE_INTEGER);
	});

	it('menangani overflow hasil pengurangan dengan aman', () => {
		const result = computeDecisionStatus(Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER);
		expect(result.status).toBe('belum-lengkap');
		expect(result.reserveDelta).toBeNull();
	});
});

describe('Fixture terisolasi Warung Nasi dan Kedai Kopi', () => {
	it('menyediakan dua usaha terpisah dengan akun pemilik dan pencatat', () => {
		expect(businessesData.businesses).toHaveLength(2);
		for (const business of businessesData.businesses) {
			const roles = business.actors.map((actor) => actor.role);
			expect(roles).toContain('pemilik');
			expect(roles).toContain('pencatat');
		}
		expect(businessesData.businesses[0].id).not.toBe(businessesData.businesses[1].id);
	});

	it('menghitung kekurangan Rp30.000 dan status kritis untuk Warung Nasi', () => {
		const scenario = scenariosData.scenarios.find((item) => item.id === 'warung-kritis-rp30000');
		expect(scenario).toBeDefined();
		const result = computeDecisionStatus(
			scenario?.projectedCash,
			scenario?.reserveLimit,
			scenario?.baselineCash
		);
		expect(result.status).toBe('kritis');
		expect(result.statusLabel).toBe('Kritis');
		expect(result.reserveDelta).toBe(-30000);
		expect(result.headline).toBe('Uang belanja kurang Rp30.000 dari batas aman');
	});

	it('menghitung kelebihan Rp75.000 dan status stabil untuk Kedai Kopi', () => {
		const scenario = scenariosData.scenarios.find((item) => item.id === 'kopi-stabil');
		expect(scenario).toBeDefined();
		const result = computeDecisionStatus(
			scenario?.projectedCash,
			scenario?.reserveLimit,
			scenario?.baselineCash
		);
		expect(result.status).toBe('stabil');
		expect(result.statusLabel).toBe('Stabil');
		expect(result.reserveDelta).toBe(75000);
		expect(result.headline).toBe('Uang belanja lebih Rp75.000 dari batas aman');
	});

	it('menandai waspada bila kas turun dari acuan tetapi masih memenuhi batas aman', () => {
		const result = computeDecisionStatus(1250000, 1230000, 1300000);
		expect(result.status).toBe('waspada');
		expect(result.statusLabel).toBe('Waspada');
		expect(result.reserveDelta).toBe(20000);
	});

	it('menangani skenario kosong sebagai belum cukup data, bukan nol', () => {
		const empty = scenariosData.scenarios.find((item) => item.id === 'warung-kosong');
		expect(empty).toBeDefined();
		const result = computeDecisionStatus(empty?.projectedCash, empty?.reserveLimit);
		expect(result.status).toBe('belum-lengkap');
		expect(result.statusLabel).toBe('Belum cukup data');
	});
});
