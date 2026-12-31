import { describe, expect, it } from 'vitest';
import fixture from '../../../tests/fixtures/c-02/simulation-parameters.json';
import {
	formatRupiah,
	formatSignedRupiah,
	isLatestRequestId,
	isValidContext,
	isValidResult,
	toInputDraft,
	validateSimulationParameters
} from '@/lib/utils/simulation-parameters';

describe('simulation-parameters utils (C-02)', () => {
	it('validates fixture context payload', () => {
		expect(isValidContext(fixture)).toBe(true);
		expect(
			isValidContext({
				...fixture,
				risk: { ...fixture.risk, title: { bad: 'object' } }
			})
		).toBe(false);
		expect(
			isValidContext({
				...fixture,
				risk: { ...fixture.risk, summary: null }
			})
		).toBe(false);
	});

	it('formats Rupiah values cleanly in Indonesian format', () => {
		expect(formatRupiah(1215000)).toBe('Rp1.215.000');
		expect(formatRupiah(-30000)).toBe('−Rp30.000');
		expect(formatRupiah(-1.5)).toBe('−Rp2');
		expect(formatRupiah(-0.5)).toBe('−Rp1');
		expect(formatRupiah(-0.1)).toBe('Rp0');
		expect(formatSignedRupiah(70000)).toBe('+Rp70.000');
		expect(formatSignedRupiah(-15000)).toBe('−Rp15.000');
		expect(formatSignedRupiah(-1.5)).toBe('−Rp2');
		expect(formatSignedRupiah(0)).toBe('Rp0');
	});

	it('rejects integers beyond safe integer precision', () => {
		const check = validateSimulationParameters({
			unitPrice: '10500',
			volume: '9007199254740993',
			unitMaterialCost: '7000'
		});
		expect(check.valid).toBe(false);
		expect(check.errors.volume).toContain('terlalu besar');
	});

	it('accepts valid integer parameters for Rp10.500 and 90 portions', () => {
		const check = validateSimulationParameters({
			unitPrice: '10500',
			volume: '90',
			unitMaterialCost: '7000'
		});
		expect(check.valid).toBe(true);
		expect(check.values).toEqual({
			unitPrice: 10500,
			volume: 90,
			unitMaterialCost: 7000
		});
		expect(check.errors).toEqual({});
	});

	it('rejects empty and negative inputs with field-level messages', () => {
		const check = validateSimulationParameters({
			unitPrice: '',
			volume: '-1',
			unitMaterialCost: '7000'
		});
		expect(check.valid).toBe(false);
		expect(check.errors.unitPrice).toContain('tidak boleh kosong');
		expect(check.errors.volume).toContain('tidak boleh negatif');
		expect(check.errors.unitMaterialCost).toBeUndefined();
	});

	it('rejects decimal inputs for whole-unit fields', () => {
		const check = validateSimulationParameters({
			unitPrice: '10500',
			volume: '90.5',
			unitMaterialCost: '7000'
		});
		expect(check.valid).toBe(false);
		expect(check.errors.volume).toContain('bilangan bulat');
	});

	it('converts parameter values to string draft', () => {
		expect(toInputDraft(fixture.initialParameters)).toEqual({
			unitPrice: '10000',
			volume: '100',
			unitMaterialCost: '7000'
		});
	});

	it('guards against late/stale responses using request ID ordering', () => {
		expect(isLatestRequestId(2, 2)).toBe(true);
		expect(isLatestRequestId(1, 2)).toBe(false);
	});

	it('validates calculation result payload', () => {
		const result = {
			parameters: { unitPrice: 10500, volume: 90, unitMaterialCost: 7000 },
			revenue: 945000,
			materialTotal: 630000,
			fixedCost: 100000,
			closingCash: 1215000,
			reserveGap: -15000,
			deltaFromRisk: 15000,
			deltaFromBaseline: -85000
		};
		expect(isValidResult(result)).toBe(true);
		expect(isValidResult({ ...result, closingCash: Number.NaN })).toBe(false);
	});
});
