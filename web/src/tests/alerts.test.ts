import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getInitialEarlyWarnings } from '@/lib/adapters/runtime';
import { EarlyWarningList } from '@/lib/components/EarlyWarningList';
import type { EarlyWarningItem, RiskDetailSummary } from '@/lib/contracts/alerts';
import {
	buildAlertDedupeKey,
	countUnreadActiveAlerts,
	deduplicateAlerts,
	mapAlertBadge,
	sanitizeRiskHref
} from '@/lib/utils/alerts';

interface AlertFixtureFile {
	meta: {
		initialCash: number;
		fixedCost: number;
		reserveLimit: number;
		portions: number;
		sellingPrice: number;
		baselineIngredientCost: number;
		raisedIngredientCost: number;
		adjustedSellingPrice: number;
		projectedCashRaised: number;
		projectedCashAdjusted: number;
		shortfallAmount: number;
	};
	risks: RiskDetailSummary[];
	alerts: EarlyWarningItem[];
}

const fixturePath = path.resolve(process.cwd(), '../tests/fixtures/b-03/alerts.json');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as AlertFixtureFile;

describe('Fixture B-03 (#22) sesuai angka Warung Nasi sintetis', () => {
	it('menghasilkan kas akhir Rp1.200.000 (kurang Rp30.000) dan Rp1.250.000 setelah penyesuaian harga', () => {
		const { meta } = fixture;
		const raisedCash =
			meta.initialCash + meta.portions * meta.sellingPrice - (meta.portions * meta.raisedIngredientCost + meta.fixedCost);
		const adjustedCash =
			meta.initialCash + meta.portions * meta.adjustedSellingPrice - (meta.portions * meta.raisedIngredientCost + meta.fixedCost);

		expect(raisedCash).toBe(1_200_000);
		expect(raisedCash - meta.reserveLimit).toBe(-30_000);
		expect(adjustedCash).toBe(1_250_000);
		expect(meta.projectedCashRaised).toBe(raisedCash);
		expect(meta.projectedCashAdjusted).toBe(adjustedCash);
		expect(meta.shortfallAmount).toBe(-30_000);
	});

	it('memuat dua pemberitahuan sama, satu risiko selesai, dan satu tautan tidak tersedia', () => {
		expect(fixture.alerts).toHaveLength(4);
		const deduped = deduplicateAlerts(fixture.alerts);
		expect(deduped).toHaveLength(3);

		const active = deduped.find((item) => item.alert.riskId === 'risiko-bahan-naik');
		expect(active).toBeDefined();
		expect(active?.occurrences).toBe(2);
		expect(active?.alert.id).toBe('alert-bahan-naik-2');
		expect(active?.alert.shortfallAmount).toBe(-30_000);

		const resolved = deduped.find((item) => item.alert.status === 'selesai');
		expect(resolved?.alert.id).toBe('alert-gas-selesai');

		const missing = deduped.find((item) => item.alert.status === 'tidak-tersedia');
		expect(missing?.alert.id).toBe('alert-tautan-hilang');
		expect(missing?.alert.riskAvailable).toBe(false);
	});
});

describe('Logika deduplikasi, status, dan validasi tautan peringatan dini', () => {
	it('mempertahankan status sudah dibaca bila salah satu duplikat sudah dibaca', () => {
		const [first, second] = fixture.alerts;
		const merged = deduplicateAlerts([{ ...first, read: true }, { ...second, read: false }]);
		expect(merged).toHaveLength(1);
		expect(merged[0].occurrences).toBe(2);
		expect(merged[0].alert.read).toBe(true);
		expect(countUnreadActiveAlerts(merged)).toBe(0);
	});

	it('membuat kunci deduplikasi fallback ketika dedupeKey kosong', () => {
		const base: EarlyWarningItem = {
			...fixture.alerts[0],
			dedupeKey: undefined
		};
		expect(buildAlertDedupeKey(base)).toBe(
			'warung-nasi-sintetis:risiko-bahan-naik:7–13 Desember 2026:-30000'
		);
	});

	it('mengurutkan peringatan aktif belum dibaca di paling atas', () => {
		const deduped = deduplicateAlerts(fixture.alerts);
		expect(deduped.map((item) => item.alert.status)).toEqual([
			'aktif',
			'tidak-tersedia',
			'selesai'
		]);
		expect(countUnreadActiveAlerts(deduped)).toBe(1);
	});

	it('memvalidasi tautan risiko dan menolak URL asing atau berbahaya', () => {
		expect(sanitizeRiskHref('/risiko?risiko=risiko-bahan-naik')).toBe('/risiko?risiko=risiko-bahan-naik');
		expect(sanitizeRiskHref('/risiko#risiko-bahan-naik')).toBe('/risiko#risiko-bahan-naik');
		expect(sanitizeRiskHref('/risiko/bahan-naik')).toBe('/risiko/bahan-naik');
		expect(sanitizeRiskHref('https://contoh.invalid/risiko')).toBeNull();
		expect(sanitizeRiskHref('javascript:alert(1)')).toBeNull();
		expect(sanitizeRiskHref('//contoh.invalid/risiko')).toBeNull();
		expect(sanitizeRiskHref('/risiko/../rahasia')).toBeNull();
		expect(sanitizeRiskHref('/')).toBeNull();
	});

	it('memetakan lencana status secara eksplisit untuk aktif, selesai, dan tidak tersedia', () => {
		expect(mapAlertBadge(fixture.alerts[0])).toEqual({ status: 'kritis', label: 'Perlu tindakan' });
		expect(mapAlertBadge({ ...fixture.alerts[0], shortfallAmount: 0 })).toEqual({
			status: 'waspada',
			label: 'Perlu ditinjau'
		});
		expect(mapAlertBadge(fixture.alerts[2])).toEqual({ status: 'stabil', label: 'Selesai' });
		expect(mapAlertBadge(fixture.alerts[3])).toEqual({
			status: 'belum-lengkap',
			label: 'Risiko tidak tersedia'
		});
	});
});

describe('Adapter produksi dan render SSR EarlyWarningList', () => {
	it('adapter produksi mengembalikan keadaan kosong tanpa data sintetis', () => {
		const initial = getInitialEarlyWarnings();
		expect(initial.state).toBe('empty');
		expect(initial.alerts).toEqual([]);
		expect(JSON.stringify(initial)).not.toContain('Rp30.000');
		expect(JSON.stringify(initial)).not.toContain('warung-nasi-sintetis');
	});

	it('merender peringatan aktif Rp30.000 tanpa menggandakan pemberitahuan', () => {
		const html = renderToStaticMarkup(
			createElement(EarlyWarningList, {
				data: {
					state: 'ready',
					alerts: fixture.alerts,
					risks: fixture.risks
				}
			})
		);

		expect(html).toContain('Rp30.000');
		expect(html).toContain('Digabung dari 2 pemberitahuan serupa');
		expect(html).toContain('Selesai');
		expect(html).toContain('Risiko tidak tersedia');
		expect(html).toContain('Kembali ke daftar risiko');
		expect((html.match(/data-alert-id=/g) ?? []).length).toBe(3);
		expect(html).not.toContain('Lorem ipsum');
		expect(html).not.toContain('debug');
	});

	it('merender keadaan kosong, memuat, gagal, dan risiko tidak ditemukan', () => {
		const emptyHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, { data: getInitialEarlyWarnings() })
		);
		expect(emptyHtml).toContain('Belum ada peringatan');
		expect(emptyHtml).toContain('Lengkapi data usaha');

		const loadingHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, { data: { state: 'loading', alerts: [] } })
		);
		expect(loadingHtml).toContain('aria-busy="true"');
		expect(loadingHtml).toContain('Memuat peringatan');

		const errorHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, {
				data: { state: 'error', alerts: [] }
			})
		);
		expect(errorHtml).toContain('Gagal memuat');
		expect(errorHtml).toContain('Kembali ke ringkasan usaha');

		const missingRiskHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, {
				data: {
					state: 'ready',
					alerts: fixture.alerts,
					risks: fixture.risks
				},
				initialRiskId: 'risiko-sudah-dihapus'
			})
		);
		expect(missingRiskHtml).toContain('Catatan risiko tidak ditemukan');
		expect(missingRiskHtml).toContain('Kembali ke peringatan');
	});
});
