import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('out');
const evidence = resolve('../artifacts/quality/public/d-03');
const fixture = JSON.parse(readFileSync(resolve('../tests/fixtures/d-03/approval.json'), 'utf8'));
mkdirSync(evidence, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
const viewports = [320, 360, 390, 768, 1024, 1366, 1440];

try {
	for (const width of viewports) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		const page = await context.newPage();
		page.setDefaultTimeout(8000);

		let activeScenario = 'warung-pemilik-valid';
		let submitCount = 0;
		let conflict = false;
		let lastDecisionBody = null;

		await page.route('**/*', async (route) => {
			const url = new URL(route.request().url());
			if (url.pathname === '/api/v1/businesses/usaha-aktif/plans/latest' && url.searchParams.get('view') === 'approval') {
				const payload = { ...fixture.scenarios[activeScenario], businessId: 'usaha-aktif' };
				if (conflict) {
					payload.revision += 1;
					payload.parameterHash = 'baru';
				}
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify(payload)
				});
			}
			if (url.pathname.endsWith('/decisions') && route.request().method() === 'POST') {
				submitCount += 1;
				if (conflict && submitCount === 1) return route.fulfill({ status: 409, body: '{}' });
				lastDecisionBody = JSON.parse(route.request().postData() ?? '{}');
				await new Promise((r) => setTimeout(r, 150));
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						decisionId: `dec-${submitCount}`,
						revision: lastDecisionBody.revision,
						choice: lastDecisionBody.choice,
						execution: lastDecisionBody.choice === 'reject' ? 'not_applicable' : 'executed'
					})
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

		await page.goto('http://arsa.test/rencana/persetujuan', { waitUntil: 'networkidle' });
		await page.getByRole('heading', { name: 'Tinjau dan Putuskan Rencana' }).waitFor();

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
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
			await page.screenshot({ path: `${evidence}/${width}-siap.png`, fullPage: true });

			// 1. Uji ketukan ganda hanya mengirim 1 permintaan
			const approveBtn = page.getByRole('button', { name: 'Setujui rencana' });
			await approveBtn.evaluate((el) => {
				el.click();
				el.click();
			});
			await page.locator('.approval-banner-stable').waitFor();
			assert.equal(submitCount, 1, 'Ketukan ganda tidak boleh mengirim lebih dari 1 request');
			await page.screenshot({ path: `${evidence}/${width}-disetujui.png`, fullPage: true });

			// 2. Uji penolakan tidak memicu eksekusi
			submitCount = 0;
			await page.reload({ waitUntil: 'networkidle' });
			await page.getByRole('button', { name: 'Tolak' }).click();
			await page.locator('.approval-banner-stable').waitFor();
			assert.equal(lastDecisionBody?.choice, 'reject');

			// Konflik mewajibkan tinjauan ulang sebelum pengiriman berikutnya.
			submitCount = 0;
			await page.reload({ waitUntil: 'networkidle' });
			conflict = true;
			await approveBtn.click();
			const review = page.getByRole('button', { name: 'Gunakan angka revisi terbaru' });
			await review.waitFor();
			assert(await approveBtn.isDisabled());
			await review.click();
			await approveBtn.click();
			await page.locator('.approval-banner-stable').waitFor();
			assert.equal(lastDecisionBody.revision, 2);
			assert.equal(lastDecisionBody.parameter_hash, 'baru');
			conflict = false;

			// 3. Uji peran pencatat ditolak
			activeScenario = 'warung-pencatat-ditolak';
			await page.reload({ waitUntil: 'networkidle' });
			await page.locator('.approval-banner-critical').waitFor();
			assert.equal(await page.getByRole('button', { name: 'Setujui rencana' }).isDisabled(), true);

			// 4. Uji kedaluwarsa ditolak
			activeScenario = 'warung-kedaluwarsa';
			await page.reload({ waitUntil: 'networkidle' });
			await page.locator('.approval-banner-critical').waitFor();
			assert.equal(await page.getByRole('button', { name: 'Setujui rencana' }).isDisabled(), true);
			await page.screenshot({ path: `${evidence}/${width}-ditolak-izin.png`, fullPage: true });
		}

		await context.close();
		console.log(`D-03 browser test lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
