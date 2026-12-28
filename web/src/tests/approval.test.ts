import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ApprovalCandidate } from '$lib/contracts/approval';
import {
	buildDecisionIdempotencyKey,
	evaluateApprovalEligibility
} from '$lib/utils/approval';

const fixturePath = path.resolve(process.cwd(), '../tests/fixtures/d-03/approval.json');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as {
	scenarios: Record<string, ApprovalCandidate>;
};

describe('Otorisasi dan integritas persetujuan manusia (D-03)', () => {
	const fixedNow = Date.parse('2026-12-22T12:00:00Z');

	it('mengizinkan pemilik menyetujui revisi yang sesuai dan belum kedaluwarsa', () => {
		const c = fixture.scenarios['warung-pemilik-valid'];
		const res = evaluateApprovalEligibility(c, c.revision, c.parameterHash, fixedNow);
		expect(res.allowed).toBe(true);
		expect(res.reasonCode).toBe('ok');
	});

	it('menolak pencatat meskipun handler dipanggil langsung', () => {
		const c = fixture.scenarios['warung-pencatat-ditolak'];
		const res = evaluateApprovalEligibility(c, c.revision, c.parameterHash, fixedNow);
		expect(res.allowed).toBe(false);
		expect(res.reasonCode).toBe('role_forbidden');
	});

	it('menolak keputusan kedaluwarsa', () => {
		const c = fixture.scenarios['warung-kedaluwarsa'];
		const res = evaluateApprovalEligibility(c, c.revision, c.parameterHash, fixedNow);
		expect(res.allowed).toBe(false);
		expect(res.reasonCode).toBe('expired');
	});

	it('menolak jika revisi atau parameter hash berubah dari yang ditinjau', () => {
		const c = fixture.scenarios['warung-revisi-berubah'];
		const res = evaluateApprovalEligibility(
			c,
			1,
			'hash-warung-rev1-10500-100',
			fixedNow
		);
		expect(res.allowed).toBe(false);
		expect(res.reasonCode).toBe('revision_mismatch');
	});

	it('menolak jika sesi berakhir', () => {
		const c = { ...fixture.scenarios['warung-pemilik-valid'], sessionValid: false };
		const res = evaluateApprovalEligibility(c, c.revision, c.parameterHash, fixedNow);
		expect(res.allowed).toBe(false);
		expect(res.reasonCode).toBe('session_expired');
	});

	it('menghasilkan idempotency key deterministik per revisi dan pilihan', () => {
		expect(buildDecisionIdempotencyKey('plan-1', 2, 'approve')).toBe(
			'arsa-decision-plan-1-rev2-approve'
		);
	});
});

it.each([undefined, null, -1, '0', 0.5])('menolak biaya tidak valid %s', cost => {
	const candidate = fixture.scenarios['warung-pemilik-valid'];
	const changed = { ...candidate, parameters: { ...candidate.parameters, actionCost: cost as number } };
	expect(evaluateApprovalEligibility(changed, candidate.revision, candidate.parameterHash).allowed).toBe(false);
});

it.each([{}, { decision_id: 'd', revision: 2, choice: 'approve', execution: 'unreported' },
	{ decision_id: 'd', revision: 1, choice: 'reject', execution: 'not_applicable' }])(
	'menolak bukti yang tidak sesuai %j', async body => {
		const { createHttpApprovalAdapter } = await import('$lib/adapters/approval');
		const original = globalThis.fetch;
		try {
			globalThis.fetch = async () => Response.json(body);
			const result = await createHttpApprovalAdapter().submitDecision({
				businessId: 'warung', planId: 'p', revision: 1, choice: 'approve',
				parameterHash: 'rev-1', idempotencyKey: 'key'
			});
			expect(result.ok).toBe(false);
		} finally {
			globalThis.fetch = original;
		}
	}
);
