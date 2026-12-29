import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('out');
const evidence = resolve('../artifacts/quality/public/d-01');
const fixture = JSON.parse(
	readFileSync(resolve('../tests/fixtures/d-01/warung-chat.json'), 'utf8')
);
mkdirSync(evidence, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
const viewports = [320, 360, 390, 768, 1024, 1366, 1440];

try {
	for (const width of viewports) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		const page = await context.newPage();
		page.setDefaultTimeout(8000);

		let mode = 'normal';
		let callCount = 0;

		await page.route('**/*', async (route) => {
			const url = new URL(route.request().url());
			if (url.pathname === '/api/v1/recovery/messages') {
				callCount += 1;
				if (mode === 'slow') {
					await new Promise((r) => setTimeout(r, 400));
				}
				if (mode === 'fail') {
					await new Promise((r) => setTimeout(r, 300));
					return route.fulfill({
						status: 503,
						contentType: 'application/json',
						body: JSON.stringify({ message: 'unavailable' })
					});
				}
				const payload = { ...fixture.exchanges['warung-nasi-sintetis'].default };
				payload.businessId = 'usaha-aktif';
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

		await page.goto('http://arsa.test/rencana', { waitUntil: 'networkidle' });

		// 1. Validasi pesan kosong tidak mengirim request
		const textarea = page.locator('textarea');
		const submitBtn = page.getByRole('button', { name: /Kirim pertanyaan/i });
		await submitBtn.click();
		await page.locator('.chat-validation-error').waitFor();
		assert.equal(callCount, 0, 'Pesan kosong tidak boleh memanggil layanan');

		// 2. Uji respons normal Warung Nasi
		await textarea.fill('Bagaimana cara menutup kekurangan Rp30.000 minggu ini?');
		await textarea.press('Enter');
		await page.getByRole('heading', { name: /Opsi kenaikan harga Rp500/i }).waitFor();
		assert.equal(callCount, 1);

		// Pastikan bagian Fakta, Asumsi, Perkiraan, Saran dan rujukan sumber tampil
		const assistantText = await page.locator('.chat-msg-assistant').first().innerText();
		assert(assistantText.includes('Fakta usaha'));
		assert(assistantText.includes('Asumsi dipakai'));
		assert(assistantText.includes('Perkiraan dampak'));
		assert(assistantText.includes('Saran tindakan'));
		assert(assistantText.includes('Rp1.250.000'));

		// Pastikan tidak ada overflow horizontal dan target sentuh >= 44px
		assert(
			await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
			`Overflow horizontal terdeteksi pada lebar ${width}px`
		);
		assert(
			await page
				.locator('button, a, textarea')
				.evaluateAll((els) => els.every((el) => el.offsetWidth >= 44 && el.offsetHeight >= 44)),
			`Target sentuh < 44px pada lebar ${width}px`
		);

		if (width === 320 || width === 1440) {
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
			await page.screenshot({ path: `${evidence}/${width}-normal.png`, fullPage: true });
		}

		// 3. Uji pembatalan permintaan lambat & cegah kirim ganda
		if (width === 320 || width === 1440) {
			mode = 'slow';
			await textarea.fill('Cek skenario 90 porsi');
			await submitBtn.evaluate((el) => {
				el.click();
				el.click();
			});
			await page.getByRole('button', { name: 'Hentikan jawaban' }).click();
			await page.locator('.chat-status-box').getByText(/Permintaan dihentikan/i).waitFor();
			assert.equal(await textarea.inputValue(), 'Cek skenario 90 porsi');

			// 4. Uji kegagalan layanan mempertahankan input & membuka jalur manual
			mode = 'fail';
			await page.getByRole('button', { name: /Kirim pertanyaan/i }).click();
			await page.getByRole('button', { name: 'Coba lagi' }).waitFor();
			assert.equal(await textarea.inputValue(), 'Cek skenario 90 porsi');
			assert(await page.getByRole('link', { name: /Buka perbandingan manual/i }).isVisible());
			await page.screenshot({ path: `${evidence}/${width}-gagal.png`, fullPage: true });
			assert.equal(await page.locator('.comparison-table').count(), 0);
			await page.getByRole('button', { name: 'Coba lagi' }).click();
			await textarea.fill('Pertanyaan baru');
			await page.getByRole('button', { name: 'Coba lagi' }).waitFor();
			assert.equal(await textarea.inputValue(), 'Pertanyaan baru');
			mode = 'normal';
			const retry = page.waitForRequest(req => req.url().endsWith('/recovery/messages'));
			await page.getByRole('button', { name: 'Coba lagi' }).click();
			assert.equal((await retry).postDataJSON().message, 'Pertanyaan baru');
			await page.locator('.chat-msg-assistant').nth(1).waitFor();
		}

		await context.close();
		console.log(`D-01 browser test lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
