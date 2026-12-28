import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('out');
const evidence = resolve('../artifacts/quality/public/d-04');
const fixture = JSON.parse(readFileSync(resolve('../tests/fixtures/d-04/progress.json'), 'utf8'));
mkdirSync(evidence, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
const viewports = [320, 360, 390, 768, 1024, 1366, 1440];

try {
	for (const width of viewports) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		const page = await context.newPage();
		page.setDefaultTimeout(8000);

		const normalSeq = fixture.sequences['warung-normal'];
		let stepIndex = 0;
		let mode = 'sequence';
		let statusCallCount = 0;

		await page.route('**/*', async (route) => {
			const url = new URL(route.request().url());
			if (url.pathname === '/api/v1/businesses/usaha-aktif/plans/latest/status') {
				statusCallCount += 1;
				if (mode === 'disconnect') {
					await new Promise((r) => setTimeout(r, 150));
					return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
				}
				if (mode === 'stale') {
					const stale = { ...normalSeq[0], businessId: 'usaha-aktif' };
					return route.fulfill({
						status: 200,
						contentType: 'application/json',
						body: JSON.stringify(stale)
					});
				}
				if (mode === 'unconfirmed') {
					const unconfirmed = {
						...fixture.sequences['warung-unconfirmed-complete'],
						businessId: 'usaha-aktif'
					};
					return route.fulfill({
						status: 200,
						contentType: 'application/json',
						body: JSON.stringify(unconfirmed)
					});
				}
				const current = {
					...normalSeq[Math.min(stepIndex, normalSeq.length - 1)],
					businessId: 'usaha-aktif'
				};
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify(current)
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

		await page.goto('http://arsa.test/rencana/progres', { waitUntil: 'networkidle' });
		await page.locator('.progress-badge-waiting').waitFor();

		assert(
			await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
			`Overflow horizontal terdeteksi pada lebar ${width}px`
		);
		assert(
			await page
				.locator('button, a')
				.evaluateAll((els) => els.every((el) => el.offsetWidth >= 44 && el.offsetHeight >= 44)),
			`Target sentuh < 44px pada lebar ${width}px`
		);

		if (width === 320 || width === 1440) {
			// Maju ke running (tahap 2)
			stepIndex = 1;
			const refreshBtn = page.getByRole('button', { name: 'Periksa ulang status' });
			await refreshBtn.click();
			await page.locator('.progress-badge-running').waitFor();
			await page.screenshot({ path: `${evidence}/${width}-berjalan.png`, fullPage: true });

			// Pesan terlambat (tahap 1) tidak memundurkan tahap 2
			mode = 'stale';
			await refreshBtn.click();
			await page.locator('.progress-badge-running').waitFor();
			assert((await page.locator('.progress-meta').innerText()).includes('Tahap ke-2'));

			// Putus koneksi + klik ganda Periksa ulang status hanya mengirim 1 permintaan
			mode = 'disconnect';
			statusCallCount = 0;
			await Promise.all([refreshBtn.click(), refreshBtn.click()]);
			await page.locator('.progress-alert-error').waitFor();
			assert.equal(statusCallCount, 1, 'Klik ganda periksa ulang tidak boleh menggandakan permintaan');
			await page.screenshot({ path: `${evidence}/${width}-putus.png`, fullPage: true });

			// Selesai tanpa konfirmasi tersimpan tidak boleh menandai Selesai
			mode = 'unconfirmed';
			await refreshBtn.click();
			await page.locator('.progress-alert').waitFor();
			assert.equal(await page.locator('.progress-badge-completed').count(), 0);

			// Selesai terkonfirmasi (tahap 4)
			mode = 'sequence';
			stepIndex = 3;
			await refreshBtn.click();
			await page.locator('.progress-badge-completed').waitFor();
			await page.screenshot({ path: `${evidence}/${width}-selesai.png`, fullPage: true });
		}

		await context.close();
		console.log(`D-04 browser test lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
