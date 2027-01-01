import { describe, expect, it } from 'vitest';
import fixture from '../../tests/fixtures/e-02/history.json';
import type { DecisionHistoryEntry } from '$lib/contracts/decision-history';
import {
	filterEntriesByPeriod,
	findExactRevision,
	getApprovalLabel,
	getExecutionLabel,
	isValidDecisionHistorySnapshot
} from '$lib/utils/decision-history';

const entries = fixture.entries as DecisionHistoryEntry[];

describe('decision-history utils (E-02)', () => {
	it('validates fixture snapshot with draft, rejected, and approved-not-executed entries', () => {
		expect(isValidDecisionHistorySnapshot(fixture)).toBe(true);
		expect(getApprovalLabel('disetujui')).toBe('Disetujui');
		expect(getApprovalLabel('ditolak')).toBe('Ditolak');
		expect(getApprovalLabel('draf')).toBe('Draf');
		expect(getExecutionLabel('belum_dijalankan')).toBe('Belum dijalankan');
	});

	it('filters by period without mutating source entries', () => {
		const snapshotCopy = structuredClone(entries);
		const emptyPeriod = filterEntriesByPeriod(entries, '2026-W51');
		const allPeriods = filterEntriesByPeriod(entries, 'semua');

		expect(emptyPeriod).toHaveLength(0);
		expect(allPeriods).toHaveLength(3);
		expect(entries).toEqual(snapshotCopy);
	});

	it('finds the exact revision for a decision id', () => {
		const rev1 = findExactRevision(entries, 'dec-harga-10500', 1);
		const rev2 = findExactRevision(entries, 'dec-harga-10500', 2);

		expect(rev1?.approvalStatus).toBe('draf');
		expect(rev1?.projectedClosingCash).toBe(1200000);
		expect(rev2?.approvalStatus).toBe('disetujui');
		expect(rev2?.executionStatus).toBe('belum_dijalankan');
		expect(rev2?.projectedClosingCash).toBe(1250000);
	});

	it('rejects malformed snapshots', () => {
		expect(isValidDecisionHistorySnapshot(null)).toBe(false);
		expect(
			isValidDecisionHistorySnapshot({
				...fixture,
				entries: [{ ...entries[0], revision: 0 }]
			})
		).toBe(false);
	});
});
