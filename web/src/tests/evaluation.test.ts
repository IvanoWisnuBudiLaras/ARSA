import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { EvaluationContext, EvaluationDraft } from '$lib/contracts/evaluation';
import { EvaluationPageClient } from '$lib/components/EvaluationPageClient';
import {
	periodStartFromWeek,
	periodWeekFromStart,
	validateEvaluationDraft
} from '$lib/utils/evaluation';

interface EvaluationFixture {
	business_name: string;
	decision_id: string;
	period_start: string;
	projected_cash: number;
	reserve_limit: number;
	actual_cash: number;
}

const fixturePath = path.resolve(process.cwd(), '../tests/fixtures/evaluation/hasil-warung.json');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as EvaluationFixture;

const context: EvaluationContext = {
	decisionId: fixture.decision_id,
	businessName: fixture.business_name,
	periodStart: fixture.period_start,
	projectedCash: fixture.projected_cash,
	reserveLimit: fixture.reserve_limit
};

function draft(overrides: Partial<EvaluationDraft> = {}): EvaluationDraft {
	return {
		periodWeek: '2026-W50',
		executionStatus: 'executed',
		actualCash: String(fixture.actual_cash),
		allowMemory: false,
		...overrides
	};
}

describe('Periode ISO untuk evaluasi hasil', () => {
	it('mengubah awal minggu menjadi nilai input week dan kembali', () => {
		expect(periodWeekFromStart('2026-12-07')).toBe('2026-W50');
		expect(periodStartFromWeek('2026-W50')).toBe('2026-12-07');
	});

	it('menolak minggu dan tanggal yang tidak valid', () => {
		expect(periodStartFromWeek('2026-W54')).toBeNull();
		expect(periodStartFromWeek('2026-W00')).toBeNull();
		expect(periodWeekFromStart('2026-12-08')).toBeNull();
	});
});

describe('Validasi evaluasi rekomendasi', () => {
	it('menghitung selisih dari perkiraan dan batas aman untuk fixture', () => {
		const result = validateEvaluationDraft(context, draft());
		expect(result.valid).toBe(true);
		if (!result.valid) return;

		expect(result.preview.submission).toEqual({
			decision_id: fixture.decision_id,
			period_start: fixture.period_start,
			executed: true,
			confirmed: true,
			actual_cash: fixture.actual_cash,
			allow_memory: false
		});
		expect(result.preview.forecastDelta).toBe(-30000);
		expect(result.preview.reserveGap).toBe(-10000);
	});

	it('menampilkan keadaan kosong tanpa memasukkan data fixture ke layar produksi', () => {
		const markup = renderToStaticMarkup(
			createElement(EvaluationPageClient, { state: { state: 'empty' } })
		);
		expect(markup).toContain('Belum ada rencana yang siap dievaluasi');
		expect(markup).toContain('href="/rencana"');
		expect(markup).not.toContain(String(fixture.actual_cash));
	});

	it('menyediakan isian periode, status dan kas pada keadaan rencana siap', () => {
		const markup = renderToStaticMarkup(
			createElement(EvaluationPageClient, {
				state: { state: 'ready', context },
				adapter: { saveOutcome: async () => undefined }
			})
		);
		expect(markup).toContain('Minggu hasil usaha');
		expect(markup).toContain('Apakah rekomendasi dijalankan?');
		expect(markup).toContain('Kas akhir yang tercatat');
		expect(markup).toContain('Tinjau hasil');
		expect(markup).not.toContain('Konfirmasi dan simpan hasil');
	});

	it('menahan periode yang berbeda dan tidak mengubah draf', () => {
		const mismatchedDraft = draft({ periodWeek: '2026-W51' });
		const result = validateEvaluationDraft(context, mismatchedDraft);

		expect(result.valid).toBe(false);
		if (result.valid) return;
		expect(result.errors.periodWeek).toBe('Pilih minggu yang sama dengan periode rencana.');
		expect(mismatchedDraft.periodWeek).toBe('2026-W51');
	});

	it('tidak menganggap kas kosong sebagai nol', () => {
		const result = validateEvaluationDraft(context, draft({ actualCash: '' }));
		expect(result.valid).toBe(false);
		if (result.valid) return;
		expect(result.errors.actualCash).toContain('Kolom kosong tidak dianggap nol.');
	});

	it('meminta status pelaksanaan sebelum membandingkan hasil', () => {
		const result = validateEvaluationDraft(context, draft({ executionStatus: '' }));
		expect(result.valid).toBe(false);
		if (result.valid) return;
		expect(result.errors.executionStatus).toBe('Pilih apakah rekomendasi dijalankan.');
	});

	it('menahan nilai pecahan dan angka di luar batas aman', () => {
		for (const actualCash of ['1220000.5', '1e6', '9007199254740992']) {
			const result = validateEvaluationDraft(context, draft({ actualCash }));
			expect(result.valid).toBe(false);
			if (result.valid) continue;
			expect(result.errors.actualCash).toBe('Masukkan kas akhir dalam rupiah utuh.');
		}
	});

	it('menerima kas negatif yang tercatat', () => {
		const result = validateEvaluationDraft(context, draft({ actualCash: '-500' }));
		expect(result.valid).toBe(true);
		if (!result.valid) return;
		expect(result.preview.submission.actual_cash).toBe(-500);
		expect(result.preview.forecastDelta).toBe(-1250500);
	});

	it('mencatat rekomendasi yang tidak dijalankan tanpa membandingkan atau mengizinkan penggunaan', () => {
		const result = validateEvaluationDraft(
			context,
			draft({
				executionStatus: 'not-executed',
				actualCash: '',
				allowMemory: true
			})
		);

		expect(result.valid).toBe(true);
		if (!result.valid) return;
		expect(result.preview.forecastDelta).toBeNull();
		expect(result.preview.reserveGap).toBeNull();
		expect(result.preview.submission).toEqual({
			decision_id: fixture.decision_id,
			period_start: fixture.period_start,
			executed: false,
			confirmed: true,
			allow_memory: false
		});
	});

	it('memasukkan izin penggunaan hanya setelah dipilih untuk hasil yang dijalankan', () => {
		const result = validateEvaluationDraft(context, draft({ allowMemory: true }));
		expect(result.valid).toBe(true);
		if (!result.valid) return;
		expect(result.preview.submission.allow_memory).toBe(true);
	});
});
