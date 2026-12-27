import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getInitialEarlyWarnings } from '@/lib/adapters/runtime';
import { EarlyWarningList } from '@/lib/components/EarlyWarningList';
import type { EarlyWarningItem, RiskDetailSummary } from '@/lib/contracts/alerts';
import {
	applyAlertReadOverrides,
	buildAlertDedupeKey,
	countUnreadActiveAlerts,
	deduplicateAlerts,
	mapAlertBadge,
	parseRiskIdParam,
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
	it('mempertahankan status sudah dibaca bila salah satu duplikat sudah dibaca dan melacak semua memberIds', () => {
		const [first, second] = fixture.alerts;
		const merged = deduplicateAlerts([{ ...first, read: true }, { ...second, read: false }]);
		expect(merged).toHaveLength(1);
		expect(merged[0].occurrences).toBe(2);
		expect(merged[0].memberIds).toEqual([first.id, second.id]);
		expect(merged[0].alert.read).toBe(true);
		expect(countUnreadActiveAlerts(merged)).toBe(0);
	});

	it('mengizinkan grup duplikat kembali ditandai belum dibaca lewat override tingkat grup', () => {
		const [first, second] = fixture.alerts;
		const mixed = [{ ...first, read: true }, { ...second, read: false }];
		const initial = deduplicateAlerts(mixed);
		expect(initial[0].alert.read).toBe(true);
		expect(countUnreadActiveAlerts(initial)).toBe(0);

		const markedUnread = deduplicateAlerts(
			applyAlertReadOverrides(mixed, { [initial[0].key]: false })
		);
		expect(markedUnread).toHaveLength(1);
		expect(markedUnread[0].alert.read).toBe(false);
		expect(markedUnread[0].memberIds).toEqual([first.id, second.id]);
		expect(countUnreadActiveAlerts(markedUnread)).toBe(1);

		const markedReadAgain = deduplicateAlerts(
			applyAlertReadOverrides(mixed, { [initial[0].key]: true })
		);
		expect(markedReadAgain[0].alert.read).toBe(true);
		expect(countUnreadActiveAlerts(markedReadAgain)).toBe(0);
	});

	it('mencegah duplikasi memberIds bila id sama muncul berulang dan mengurutkan timestamp sama secara stabil', () => {
		const [first, second] = fixture.alerts;
		const sameId = deduplicateAlerts([first, { ...first, updatedAt: 'invalid-date' }]);
		expect(sameId).toHaveLength(1);
		expect(sameId[0].occurrences).toBe(2);
		expect(sameId[0].memberIds).toEqual([first.id]);

		const tied = deduplicateAlerts([
			{ ...second, id: 'alert-z', dedupeKey: 'k-z', updatedAt: '2026-12-07T08:00:00Z' },
			{ ...first, id: 'alert-a', dedupeKey: 'k-a', updatedAt: '2026-12-07T08:00:00Z' }
		]);
		expect(tied.map((item) => item.alert.id)).toEqual(['alert-a', 'alert-z']);
	});

	it('membuat kunci deduplikasi fallback ketika dedupeKey kosong dan memisahkan lintas usaha', () => {
		const base: EarlyWarningItem = {
			...fixture.alerts[0],
			dedupeKey: undefined
		};
		expect(buildAlertDedupeKey(base)).toBe(
			JSON.stringify(['warung-nasi-sintetis', 'fallback', 'risiko-bahan-naik', '7–13 Desember 2026', -30000])
		);
		expect(buildAlertDedupeKey({ ...base, dedupeKey: '   ', shortfallAmount: -0 })).toBe(
			JSON.stringify(['warung-nasi-sintetis', 'fallback', 'risiko-bahan-naik', '7–13 Desember 2026', 0])
		);
		expect(buildAlertDedupeKey({ ...base, dedupeKey: '   ', shortfallAmount: Number.NaN })).toBe(
			JSON.stringify(['warung-nasi-sintetis', 'fallback', 'risiko-bahan-naik', '7–13 Desember 2026', 'none'])
		);

		const usahaA = buildAlertDedupeKey({
			...base,
			businessId: 'usaha-a',
			dedupeKey: 'risiko-sama:2026-12-07'
		});
		const usahaB = buildAlertDedupeKey({
			...base,
			businessId: 'usaha-b',
			dedupeKey: 'risiko-sama:2026-12-07'
		});
		expect(usahaA).not.toBe(usahaB);
		expect(usahaA).toBe(JSON.stringify(['usaha-a', 'explicit', 'risiko-sama:2026-12-07']));
		expect(usahaB).toBe(JSON.stringify(['usaha-b', 'explicit', 'risiko-sama:2026-12-07']));
	});

	it('mempertahankan kunci eksplisit berbeda yang hanya tampak berprefiks sama dalam dua urutan', () => {
		const [base] = fixture.alerts;
		const first: EarlyWarningItem = {
			...base, id: 'explicit-short', businessId: 'usaha-a', dedupeKey: 'notice', read: false
		};
		const second: EarlyWarningItem = {
			...base, id: 'explicit-prefixed', businessId: 'usaha-a', dedupeKey: 'A:notice', read: true
		};

		for (const ordered of [[first, second], [second, first]]) {
			const result = deduplicateAlerts(ordered);
			expect(result).toHaveLength(2);
			expect(result.every((item) => item.occurrences === 1)).toBe(true);
			const byKey = new Map(result.map((item) => [item.key, item]));
			expect(byKey.get(buildAlertDedupeKey(first))?.alert.read).toBe(false);
			expect(byKey.get(buildAlertDedupeKey(second))?.alert.read).toBe(true);
		}

		const duplicates = deduplicateAlerts([first, { ...first, id: 'explicit-short-copy' }]);
		expect(duplicates).toHaveLength(1);
		expect(duplicates[0].occurrences).toBe(2);
	});

	it('memisahkan duplikat dengan dedupeKey sama lintas usaha dalam dua urutan input', () => {
		const [first, second] = fixture.alerts;
		const usahaA: EarlyWarningItem = {
			...first,
			id: 'alert-usaha-a',
			businessId: 'usaha-a',
			dedupeKey: 'risiko-sama:2026-12-07',
			read: false
		};
		const usahaB: EarlyWarningItem = {
			...second,
			id: 'alert-usaha-b',
			businessId: 'usaha-b',
			dedupeKey: 'risiko-sama:2026-12-07',
			read: false
		};

		for (const ordered of [
			[usahaA, usahaB],
			[usahaB, usahaA]
		]) {
			const deduped = deduplicateAlerts(ordered);
			expect(deduped).toHaveLength(2);
			expect(deduped.every((item) => item.occurrences === 1)).toBe(true);
			expect(deduped.map((item) => item.alert.businessId).sort()).toEqual(['usaha-a', 'usaha-b']);
			expect(countUnreadActiveAlerts(deduped)).toBe(2);
		}

		const markedARead = deduplicateAlerts(
			applyAlertReadOverrides([usahaA, usahaB], {
				[buildAlertDedupeKey(usahaA)]: true
			})
		);
		expect(markedARead.find((item) => item.alert.businessId === 'usaha-a')?.alert.read).toBe(true);
		expect(markedARead.find((item) => item.alert.businessId === 'usaha-b')?.alert.read).toBe(false);
		expect(countUnreadActiveAlerts(markedARead)).toBe(1);
	});

	it('mengurutkan peringatan aktif belum dibaca di paling atas lalu aktif sudah dibaca', () => {
		const [first, second, resolved, missing] = fixture.alerts;
		const deduped = deduplicateAlerts([
			resolved,
			missing,
			{ ...first, read: true },
			{ ...second, read: true },
			{
				...first,
				id: 'alert-aktif-baru',
				dedupeKey: 'warung-nasi-sintetis:risiko-aktif-baru:2026-12-07',
				read: false,
				updatedAt: '2026-12-07T07:00:00Z'
			}
		]);
		expect(deduped.map((item) => item.alert.id)).toEqual([
			'alert-aktif-baru',
			'alert-bahan-naik-2',
			'alert-tautan-hilang',
			'alert-gas-selesai'
		]);
		expect(countUnreadActiveAlerts(deduped)).toBe(1);
	});

	it('membaca parameter query risiko dengan aman tanpa menerima string kosong', () => {
		expect(parseRiskIdParam(null)).toBeUndefined();
		expect(parseRiskIdParam(undefined)).toBeUndefined();
		expect(parseRiskIdParam('')).toBeUndefined();
		expect(parseRiskIdParam('   ')).toBeUndefined();
		expect(parseRiskIdParam('  risiko-bahan-naik  ')).toBe('risiko-bahan-naik');
	});

	it('memvalidasi tautan risiko dan menolak URL asing, berbahaya, atau query rusak', () => {
		expect(sanitizeRiskHref('/risiko')).toBe('/risiko');
		expect(sanitizeRiskHref('/risiko?risiko=risiko-bahan-naik')).toBe('/risiko?risiko=risiko-bahan-naik');
		expect(sanitizeRiskHref('/risiko?risiko=a&tab=bukti')).toBe('/risiko?risiko=a&tab=bukti');
		expect(sanitizeRiskHref('/risiko#risiko-bahan-naik')).toBe('/risiko#risiko-bahan-naik');
		expect(sanitizeRiskHref('/risiko/bahan-naik')).toBe('/risiko/bahan-naik');
		expect(sanitizeRiskHref('https://contoh.invalid/risiko')).toBeNull();
		expect(sanitizeRiskHref('javascript:alert(1)')).toBeNull();
		expect(sanitizeRiskHref('//contoh.invalid/risiko')).toBeNull();
		expect(sanitizeRiskHref('/risiko/../rahasia')).toBeNull();
		expect(sanitizeRiskHref('/risiko?risiko=')).toBeNull();
		expect(sanitizeRiskHref('/risiko?&&=')).toBeNull();
		expect(sanitizeRiskHref('/risiko?risiko=a%2Fb')).toBeNull();
		expect(sanitizeRiskHref('/risiko?redirect=https://contoh.invalid')).toBeNull();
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

	it('mempertahankan akses draf simulasi pada halaman Risiko', async () => {
		const pageSource = readFileSync(path.resolve(process.cwd(), 'src/app/risiko/page.tsx'), 'utf8');
		expect(pageSource).toContain('href="/simulasi"');
		expect(pageSource).toContain('Buka draf simulasi');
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

		const emptyWithRiskQueryHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, {
				data: getInitialEarlyWarnings(),
				initialRiskId: 'risiko-sudah-dihapus'
			})
		);
		expect(emptyWithRiskQueryHtml).toContain('Catatan risiko tidak ditemukan');
		expect(emptyWithRiskQueryHtml).toContain('Kembali ke peringatan');
		expect(emptyWithRiskQueryHtml).toContain('Belum ada peringatan');
	});

	it('tidak menampilkan label kekurangan pada risiko surplus/nol/NaN dan memakai lencana status akurat', () => {
		const surplusHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, {
				data: {
					state: 'ready',
					alerts: fixture.alerts,
					risks: [
						{
							...fixture.risks[0],
							projectedCash: 1_250_000,
							shortfallAmount: 20_000,
							status: 'stabil'
						}
					]
				},
				initialRiskId: fixture.risks[0].id
			})
		);
		expect(surplusHtml).toContain('Risiko stabil');
		expect(surplusHtml).toContain('Selisih dari batas aman');
		expect(surplusHtml).toContain('+Rp20.000');
		expect(surplusHtml).not.toContain('Kekurangan dari batas aman');

		const nanRiskHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, {
				data: {
					state: 'ready',
					alerts: fixture.alerts,
					risks: [
						{
							...fixture.risks[0],
							projectedCash: Number.NaN,
							shortfallAmount: Number.NaN,
							status: 'belum-lengkap'
						}
					]
				},
				initialRiskId: fixture.risks[0].id
			})
		);
		expect(nanRiskHtml).toContain('Data risiko belum lengkap');
		expect(nanRiskHtml).toContain('Belum tersedia');
		expect(nanRiskHtml).not.toContain('Kekurangan dari batas aman');
	});

	it('tidak menyebut semua sudah dibaca bila peringatan non-aktif masih belum dibaca dan menolak href berbahaya', () => {
		const partialReadHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, {
				data: {
					state: 'ready',
					alerts: fixture.alerts.map((alert) =>
						alert.status === 'aktif' ? { ...alert, read: true } : alert
					),
					risks: fixture.risks
				}
			})
		);
		expect(partialReadHtml).toContain('Tidak ada peringatan aktif baru');
		expect(partialReadHtml).not.toContain('Semua sudah dibaca');

		const allReadHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, {
				data: {
					state: 'ready',
					alerts: fixture.alerts.map((alert) => ({ ...alert, read: true })),
					risks: fixture.risks
				}
			})
		);
		expect(allReadHtml).toContain('Semua sudah dibaca');

		const maliciousHrefHtml = renderToStaticMarkup(
			createElement(EarlyWarningList, {
				data: {
					state: 'ready',
					alerts: [
						{
							...fixture.alerts[0],
							id: 'alert-malicious-link',
							dedupeKey: 'warung-nasi-sintetis:malicious',
							riskId: 'risiko-tanpa-detail',
							riskAvailable: true,
							riskHref: 'javascript:alert(1)'
						}
					],
					risks: []
				}
			})
		);
		expect(maliciousHrefHtml).not.toContain('javascript:');
		expect(maliciousHrefHtml).toContain('Kembali ke daftar risiko');
	});
});
