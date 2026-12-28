import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ActionPlanDraft } from '$lib/contracts/action-plan';
import { calculateEndingCash, evaluateActionPlan } from '$lib/utils/action-plan';

const fixturePath = path.resolve(process.cwd(), '../tests/fixtures/d-02/action-plan.json');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as {
	plans: Record<string, ActionPlanDraft>;
};

describe('Kalkulasi rencana tindakan Warung Nasi (D-02)', () => {
	it('menghitung manfaat Rp50.000 pada harga Rp10.500 dan 100 porsi', () => {
		const plan = fixture.plans['warung-nasi-tetap'];
		const result = evaluateActionPlan(plan, 10500, 100);
		expect(result.costKnown).toBe(true);
		expect(result.endingCash).toBe(1250000);
		expect(result.benefitVsBaseline).toBe(50000);
		expect(result.reserveDelta).toBe(20000);
		expect(result.meetsReserve).toBe(true);
		expect(result.riskEndingCash).toBe(1215000);
		expect(result.riskReserveDelta).toBe(-15000);
		expect(result.effectiveStatus).toBe('siap-ditinjau');
	});

	it('mengubah asumsi volume ke 90 porsi menghasilkan kas Rp1.215.000 dan membatalkan status tinjauan', () => {
		const plan = fixture.plans['warung-nasi-tetap'];
		const result = evaluateActionPlan(plan, 10500, 90);
		expect(result.endingCash).toBe(1215000);
		expect(result.reserveDelta).toBe(-15000);
		expect(result.assumptionsChanged).toBe(true);
		expect(result.effectiveStatus).toBe('perlu-tinjau-ulang');
	});

	it('menandai kedua opsi gagal memenuhi batas aman jika cadangan naik ke Rp1.260.000', () => {
		const plan = fixture.plans['warung-nasi-tetap'];
		const opt100 = evaluateActionPlan(plan, 10500, 100, 1260000);
		expect(opt100.endingCash).toBe(1250000);
		expect(opt100.reserveDelta).toBe(-10000);
		expect(opt100.meetsReserve).toBe(false);

		const opt90 = evaluateActionPlan(plan, 10500, 90, 1260000);
		expect(opt90.endingCash).toBe(1215000);
		expect(opt90.reserveDelta).toBe(-45000);
		expect(opt90.meetsReserve).toBe(false);
	});

	it('menandai biaya belum diketahui dan tidak menganggapnya nol', () => {
		const plan = fixture.plans['warung-biaya-belum-diketahui'];
		const result = evaluateActionPlan(plan, 10500, 100);
		expect(result.costKnown).toBe(false);
		expect(result.endingCash).toBeNull();
		expect(result.effectiveStatus).toBe('belum-lengkap');
	});

	it('menolak nilai negatif, desimal, atau overflow', () => {
		expect(calculateEndingCash(-1, 10000, 7000, 100, 100000, 0)).toBeNull();
		expect(calculateEndingCash(1000000, 10500.5, 7000, 100, 100000, 0)).toBeNull();
		expect(calculateEndingCash(Number.MAX_SAFE_INTEGER, 10000, 0, 1000, 0, 0)).toBeNull();
	});

	it('menjaga isolasi rencana Kedai Kopi', () => {
		const kopi = fixture.plans['kedai-kopi-sintetis'];
		const result = evaluateActionPlan(kopi, 15000, 80);
		expect(result.endingCash).toBe(1090000);
		expect(result.meetsReserve).toBe(true);
	});
});
