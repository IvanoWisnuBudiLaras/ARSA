import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('out');
const evidence = resolve('../artifacts/quality/public/c-01');
const fixture = JSON.parse(
	readFileSync(resolve('../tests/fixtures/c-01/simulation-workspace.json'), 'utf8')
);
mkdirSync(evidence, { recursive: true });

const apiPath = '/api/v1/businesses/usaha-aktif/risks/risiko-aktif/simulation-workspace';
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
const viewports = [320, 360, 390, 768, 1024, 1366, 1440];

async function assertLayout(page, width) {
	assert(
		await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
		`Overflow horizontal terdeteksi pada lebar ${width}px`
	);
	assert(
		await page
			.locator('input, button, a, select')
			.evaluateAll((els) => els.every((el) => el.offsetWidth >= 44 && el.offsetHeight >= 44)),
		`Target sentuh < 44px pada lebar ${width}px`
	);
}

try {
	for (const width of viewports) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		const recordEvidence = width === 320 || width === 1440;
		if (recordEvidence) {
			await context.tracing.start({ screenshots: true, snapshots: true });
		}
		const page = await context.newPage();
		page.setDefaultTimeout(8000);

		let scenario = 'ready';
		let failNextVersion = false;
		const requested = [];

		await page.route('**/*', async (route) => {
			const url = new URL(route.request().url());
			if (url.pathname === apiPath) {
				requested.push(url.search);
				const version = url.searchParams.get('version');
				if (scenario === 'empty') {
					return route.fulfill({
						status: 200,
						contentType: 'application/json',
						body: JSON.stringify(fixture.scenarios.empty)
					});
				}
				if (version === '2' && failNextVersion) {
					failNextVersion = false;
					return route.fulfill({
						status: 503,
						contentType: 'application/json',
						body: JSON.stringify({ message: 'unavailable' })
					});
				}
				const payload =
					version === '2' ? fixture.scenarios['ready-v2'] : fixture.scenarios['ready-v1'];
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify(payload)
				});
			}

			let path = url.pathname === '/' ? '/index.html' : url.pathname;
			if (!path.includes('.') && existsSync(resolve(root, '.' + path + '.html'))) {
				path = path + '.html';
			}
			const file = resolve(root, '.' + path);
			if (url.origin !== 'http://arsa.test' || !file.startsWith(root + sep) || !existsSync(file)) {
				return route.fulfill({ status: 404, body: '' });
			}
			return route.fulfill({ path: file });
		});

		await page.goto('http://arsa.test/simulasi', { waitUntil: 'networkidle' });
		await page.getByRole('heading', { name: 'Ruang Kerja Simulasi', level: 1 }).waitFor();

		assert.equal(await page.locator('.main-nav .nav-link.is-active').innerText(), 'Risiko');
		assert.equal(await page.locator('.main-nav .nav-link.is-active').getAttribute('aria-current'), 'page');

		const main = page.locator('main');
		let mainText = await main.innerText();
		assert(mainText.includes('Warung Nasi Sintetis'));
		assert(mainText.includes('7–13 Desember 2026'));
		assert(mainText.includes('Kondisi acuan'));
		assert(mainText.includes('Tanpa tindakan'));
		assert(mainText.includes('Rp1.300.000'), 'Acuan Rp1.300.000 harus terlihat');
		assert(mainText.includes('Rp1.200.000'), 'Tanpa tindakan Rp1.200.000 harus terlihat');
		assert(mainText.includes('Rp1.230.000'), 'Batas aman Rp1.230.000 harus terlihat');
		assert(mainText.includes('−Rp30.000'), 'Kekurangan Rp30.000 harus terlihat');
		assert(mainText.includes('−Rp100.000'), 'Dampak ke kas harus terlihat');
		assert(mainText.includes('Profil versi 1'));

		const rows = await page.locator('.sim-table tbody tr').allInnerTexts();
		assert(
			rows.some(
				(row) =>
					row.includes('Kondisi acuan') &&
					row.includes('Rp1.300.000') &&
					row.includes('+Rp70.000')
			),
			'Baris kondisi acuan harus memuat Rp1.300.000 dan jarak +Rp70.000'
		);
		assert(
			rows.some(
				(row) =>
					row.includes('Tanpa tindakan') &&
					row.includes('Rp1.200.000') &&
					row.includes('−Rp30.000')
			),
			'Baris tanpa tindakan harus memuat Rp1.200.000 dan jarak −Rp30.000'
		);

		await assertLayout(page, width);

		if (recordEvidence) {
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
			await page.screenshot({ path: `${evidence}/${width}-simulasi.png`, fullPage: true });

			// Ubah versi profil dengan keyboard: perbandingan ditahan sampai ditinjau ulang.
			const select = page.getByLabel('Versi profil');
			await select.focus();
			await page.keyboard.press('ArrowDown');
			await page
				.getByRole('heading', { name: 'Perbandingan versi 1 ditahan', level: 2 })
				.waitFor();
			mainText = await main.innerText();
			assert(mainText.includes('Perbandingan versi 1 ditahan'));
			assert(!mainText.includes('Rp1.200.000'), 'Perbandingan lama harus ditahan saat versi berubah');
			assert(!mainText.includes('Rp1.350.000'), 'Angka versi baru belum boleh tampil');
			await assertLayout(page, width);
			await page.screenshot({ path: `${evidence}/${width}-versi-ditahan.png`, fullPage: true });

			await page.keyboard.press('Tab');
			assert.equal(
				await page.evaluate(() => document.activeElement?.textContent?.trim()),
				'Tinjau ulang versi 2'
			);

			// Kegagalan memuat versi baru: perbandingan tetap ditahan dan bisa dicoba lagi.
			failNextVersion = true;
			await page.keyboard.press('Enter');
			await page.locator('.sim-inline-error').waitFor();
			mainText = await main.innerText();
			assert(mainText.includes('Perbandingan versi 1 ditahan'));
			assert(mainText.includes('Ruang kerja simulasi belum dapat dimuat'));
			assert(!mainText.includes('Rp1.350.000'));
			await page.screenshot({ path: `${evidence}/${width}-versi-gagal.png`, fullPage: true });

			const retryVersion = page.getByRole('button', { name: 'Tinjau ulang versi 2' });
			await retryVersion.focus();
			await page.keyboard.press('Enter');
			await page.locator('.sim-version-chip').filter({ hasText: 'Profil versi 2' }).waitFor();
			mainText = await main.innerText();
			assert(mainText.includes('Rp1.350.000'), 'Acuan versi 2 harus terlihat');
			assert(mainText.includes('Rp1.250.000'), 'Tanpa tindakan versi 2 harus terlihat');
			assert(mainText.includes('+Rp120.000'));
			assert(mainText.includes('+Rp20.000'));
			assert(!mainText.includes('Rp1.300.000'));
			assert.equal(
				await page.evaluate(() => document.activeElement?.id),
				'sim-comparison-title',
				'Fokus keyboard berpindah ke judul perbandingan setelah versi baru ditinjau'
			);
			await page.screenshot({ path: `${evidence}/${width}-versi-2.png`, fullPage: true });

			// Membatalkan tinjauan mengembalikan perbandingan versi 2 dan fokus ke pilihan versi.
			await select.selectOption('1');
			await page
				.getByRole('heading', { name: 'Perbandingan versi 2 ditahan', level: 2 })
				.waitFor();
			mainText = await main.innerText();
			assert(!mainText.includes('Rp1.350.000'), 'Perbandingan versi 2 harus ditahan saat memilih versi 1');
			await page.getByRole('button', { name: 'Kembali ke versi 2' }).click();
			await page.locator('.sim-version-chip').filter({ hasText: 'Profil versi 2' }).waitFor();
			assert(
				(await main.innerText()).includes('Rp1.350.000'),
				'Membatalkan tinjauan harus mempertahankan versi 2'
			);
			assert.equal(
				await page.evaluate(() => document.activeElement?.tagName),
				'SELECT',
				'Fokus keyboard kembali ke pilihan versi setelah pembatalan'
			);

			// Profil kosong mengarahkan pemilik ke pengisian data usaha.
			scenario = 'empty';
			await page.reload({ waitUntil: 'networkidle' });
			await page
				.getByRole('heading', { name: 'Lengkapi data usaha untuk mulai simulasi' })
				.waitFor();
			mainText = await main.innerText();
			assert(mainText.includes('Harga jual per porsi'));
			assert(mainText.includes('Biaya bahan per porsi'));
			assert(mainText.includes('Jumlah porsi terjual'));
			assert(!mainText.includes('Rp1.200.000'));
			assert.equal(
				await page.getByRole('link', { name: 'Lengkapi data usaha' }).getAttribute('href'),
				'/'
			);
			await assertLayout(page, width);
			await page.screenshot({ path: `${evidence}/${width}-profil-kosong.png`, fullPage: true });
		}

		assert.equal(requested[0], '', 'Pemuatan awal tidak meminta versi tertentu');
		if (recordEvidence) {
			assert(
				requested.filter((query) => query === '?version=2').length >= 2,
				'Tinjau ulang versi harus meminta ?version=2'
			);
		}

		if (recordEvidence) {
			await context.tracing.stop({ path: `${evidence}/${width}-trace.zip` });
		}
		await context.close();
		console.log(`C-01 browser test lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
