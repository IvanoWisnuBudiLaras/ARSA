import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('out');
const evidence = resolve('../artifacts/quality/public/d-02');
const fixture = JSON.parse(
	readFileSync(resolve('../tests/fixtures/d-02/action-plan.json'), 'utf8')
);
mkdirSync(evidence, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
const viewports = [320, 360, 390, 768, 1024, 1366, 1440];

try {
	for (const width of viewports) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		const page = await context.newPage();
		page.setDefaultTimeout(8000);

		let scenarioKey = 'warung-nasi-tetap';

		await page.route('**/*', async (route) => {
			const url = new URL(route.request().url());
			if (url.pathname === '/api/v1/businesses/usaha-aktif/plans/latest') {
				const payload = { ...fixture.plans[scenarioKey], businessId: 'usaha-aktif' };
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

		await page.goto('http://arsa.test/rencana/draf', { waitUntil: 'networkidle' });
		await page.getByRole('heading', { name: 'Rencana Tindakan Pemulihan' }).waitFor();

		const bodyText = await page.locator('main').innerText();
		assert(bodyText.includes('+Rp50.000'), 'Manfaat Rp50.000 harus terlihat');
		assert(bodyText.includes('Rp1.250.000'), 'Kas akhir Rp1.250.000 harus terlihat');
		assert(bodyText.includes('Rp1.215.000'), 'Risiko kas Rp1.215.000 harus terlihat');

		assert(
			await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
			`Overflow horizontal terdeteksi pada lebar ${width}px`
		);
		assert(
			await page
				.locator('input, button, a')
				.evaluateAll((els) => els.every((el) => el.offsetWidth >= 44 && el.offsetHeight >= 44)),
			`Target sentuh < 44px pada lebar ${width}px`
		);

		if (width === 320 || width === 1440) {
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
			await page.screenshot({ path: `${evidence}/${width}-rencana.png`, fullPage: true });

			// Ubah asumsi volume ke 90 porsi -> status berubah menjadi Perlu tinjau ulang
			const volumeInput = page.getByLabel('Perkiraan terjual (porsi)');
			const price = page.getByLabel('Harga jual per porsi (Rp)');
			await price.fill('11000');
			assert((await page.locator('.plan-meta').allTextContents()).some(t => t.includes('Rp1.260.000') && t.includes('+Rp30.000')));
			const next = page.getByRole('button', { name: 'Lanjut ke persetujuan' });
			assert(await next.isDisabled());
			await price.fill('');
			assert(await next.isDisabled());
			await price.fill('10500');
			await volumeInput.fill('90');
			await page.locator('.plan-badge-perlu-tinjau-ulang').waitFor();
			await page.getByRole('button', { name: 'Pulihkan acuan awal' }).click();
			await page.locator('.plan-badge-siap-ditinjau').waitFor();

			// Uji draf dengan biaya belum diketahui
			scenarioKey = 'warung-biaya-belum-diketahui';
			await page.reload({ waitUntil: 'networkidle' });
			await page.locator('.plan-alert-critical').waitFor();
			const continueBtn = page.getByRole('button', { name: 'Lanjut ke persetujuan' });
			assert.equal(await continueBtn.isDisabled(), true);
			await page.screenshot({ path: `${evidence}/${width}-biaya-kosong.png`, fullPage: true });
		}

		await context.close();
		console.log(`D-02 browser test lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
