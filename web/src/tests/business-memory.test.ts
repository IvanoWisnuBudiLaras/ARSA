import { describe, expect, it, vi } from 'vitest';
import fixture from '../../tests/fixtures/e-01/memory.json';
import { createHttpBusinessMemoryAdapter } from '$lib/adapters/business-memory';
import type { BusinessMemoryItem } from '$lib/contracts/business-memory';
import {
	isValidMemoryItem,
	isValidMemorySnapshot,
	partitionMemories,
	validateMemoryValue
} from '$lib/utils/business-memory';

const populatedItems = fixture.populated.items as BusinessMemoryItem[];

describe('business-memory utils (E-01)', () => {
	it('validates populated and empty fixtures', () => {
		expect(isValidMemorySnapshot(fixture.populated)).toBe(true);
		expect(isValidMemorySnapshot(fixture.empty)).toBe(true);
	});

	it('rejects malformed snapshots and items', () => {
		expect(isValidMemorySnapshot(null)).toBe(false);
		expect(isValidMemorySnapshot({ ...fixture.populated, items: [{}] })).toBe(false);
		expect(isValidMemoryItem({ ...fixture.populated.items[0], status: 'unknown' })).toBe(false);
		expect(isValidMemoryItem({ ...fixture.populated.items[0], value: '   ' })).toBe(false);
	});

	it('partitions active and expired memories cleanly', () => {
		const { active, expired } = partitionMemories(populatedItems);
		expect(active).toHaveLength(1);
		expect(active[0].id).toBe('mem-cadangan');
		expect(active[0].value).toBe('Rp1.230.000');
		expect(expired).toHaveLength(1);
		expect(expired[0].id).toBe('mem-harga-lama');
	});

	it('validates owner corrections', () => {
		expect(validateMemoryValue('Rp1.250.000')).toEqual({ valid: true, error: '' });
		expect(validateMemoryValue('   ').valid).toBe(false);
		expect(validateMemoryValue('a'.repeat(201)).valid).toBe(false);
	});

	it('does not silently succeed when delete fails over HTTP', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
			new Response('error', { status: 500 })
		);
		const adapter = createHttpBusinessMemoryAdapter('warung-nasi-synthetis');

		await expect(adapter.deleteItem('mem-cadangan')).rejects.toThrow(
			'Catatan belum dapat dihapus saat ini. Catatan masih tersimpan.'
		);
		fetchSpy.mockRestore();
	});
});
