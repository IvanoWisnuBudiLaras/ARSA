import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ExecutionProgressEvent } from '$lib/contracts/execution-progress';
import { applyProgressEvent } from '$lib/utils/execution-progress';

const fixturePath = path.resolve(process.cwd(), '../tests/fixtures/d-04/progress.json');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as {
	sequences: {
		'warung-normal': ExecutionProgressEvent[];
		'warung-unconfirmed-complete': ExecutionProgressEvent;
		'warung-failed': ExecutionProgressEvent;
		'warung-cancelled': ExecutionProgressEvent;
	};
};

describe('Reducer monotonik progres eksekusi agen (D-04)', () => {
	it('bergerak maju hingga selesai hanya bila persistedConfirmation bernilai true', () => {
		const events = fixture.sequences['warung-normal'];
		let state = null;
		for (const ev of events) {
			state = applyProgressEvent(state, ev);
		}
		expect(state?.status).toBe('completed');
		expect(state?.persistedConfirmation).toBe(true);
		expect(state?.uncertainResult).toBe(false);
		expect(state?.sequence).toBe(4);
	});

	it('mengabaikan pesan terlambat (sequence lebih kecil) dan tidak mundur dari status terminal', () => {
		const events = fixture.sequences['warung-normal'];
		const completed = events.reduce((acc, ev) => applyProgressEvent(acc, ev), null as ReturnType<typeof applyProgressEvent> | null);
		const staleEvent = events[1]; // sequence 2, status running
		const afterStale = applyProgressEvent(completed, staleEvent);
		expect(afterStale).toEqual(completed);
		expect(afterStale?.status).toBe('completed');
		expect(afterStale?.sequence).toBe(4);
	});

	it('menolak menandai selesai jika persistedConfirmation bernilai false', () => {
		const unconfirmed = fixture.sequences['warung-unconfirmed-complete'];
		const state = applyProgressEvent(null, unconfirmed);
		expect(state.status).toBe('awaiting_approval');
		expect(state.uncertainResult).toBe(true);
		expect(state.persistedConfirmation).toBe(false);
	});

	it('menampilkan status gagal dan dibatalkan tanpa membocorkan log internal', () => {
		const failed = applyProgressEvent(null, fixture.sequences['warung-failed']);
		expect(failed.status).toBe('failed');
		expect(failed.errorSummary).not.toMatch(/traceback|exception|sql|stack/i);

		const cancelled = applyProgressEvent(null, fixture.sequences['warung-cancelled']);
		expect(cancelled.status).toBe('cancelled');
	});
});
