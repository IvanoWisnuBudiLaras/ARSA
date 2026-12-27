import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('out');
const evidence = resolve('../artifacts/quality/public/core-02');
mkdirSync(evidence, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });

try {
	for (const width of [320, 1440]) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		await context.tracing.start({ screenshots: true, snapshots: true });
		const page = await context.newPage();
		page.setDefaultTimeout(8000);
		// Sajikan hanya ekspor lokal. Tes tidak boleh menghubungi layanan nyata.
		await page.route('**/*', async route => {
			const url = new URL(route.request().url());
			const path = url.pathname === '/' ? '/index.html' : url.pathname;
			const file = resolve(root, '.' + path);
			if (url.origin !== 'http://arsa.test' || !file.startsWith(root + sep) || !existsSync(file)) {
				return route.fulfill({ status: 404, body: '' });
			}
			return route.fulfill({ path: file });
		});
		await page.goto('http://arsa.test/', { waitUntil: 'networkidle' });
		const title = page.locator('h1');
		const initial = await title.innerText();
		const announcement = await page.locator('.sr-only[role=status]').elementHandle();
		assert.equal(await announcement.innerText(), '');
		const cash = page.locator('#saldo-awal');
		const submit = page.locator('button[type=submit]');
		async function shot(state) {
			// Kembalikan navigasi melekat ke atas agar bukti satu halaman tidak menutupi isian.
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
			await page.screenshot({ path: evidence + '/' + width + '-' + state + '.png', fullPage: true });
		}
		for (let i = 0; i < 15 && !(await cash.evaluate(el => el.matches(':focus'))); i++) {
			await page.keyboard.press('Tab');
		}
		assert(await cash.evaluate(el => el.matches(':focus-visible')));
		for (const value of ['1300000', '1230000', '100000']) {
			await page.keyboard.type(value);
			await page.keyboard.press('Tab');
		}
		await page.keyboard.press('Enter');
		await page.getByRole('heading', { name: 'Uang belanja kurang Rp30.000 dari batas aman' }).waitFor();
		assert.equal(await announcement.innerText(), 'Minggu ini. Uang belanja kurang Rp30.000 dari batas aman');
		assert.equal(await page.locator('.period-pill').innerText(), 'Minggu ini');
		assert.equal(await page.locator('.summary-actions a').count(), 1);
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		assert(await page.locator('input,button,a').evaluateAll(els =>
			els
				.filter(el => el.getClientRects().length > 0)
				.every(el => el.offsetWidth >= 44 && el.offsetHeight >= 44)));
		await shot('hasil');
		await cash.fill('');
		assert.equal(await announcement.innerText(), '');
		assert.equal(await title.innerText(), initial, 'Hasil lama masih terlihat setelah saldo dihapus');
		await submit.click();
		await page.locator('.form-error').waitFor();
		assert.equal(await title.innerText(), initial);
		await shot('kosong');
		for (const invalid of ['-1', '1.5', '9007199254740992']) {
			await cash.fill(invalid);
			await submit.click();
			await page.locator('.form-error').waitFor();
			assert.equal(await title.innerText(), initial);
		}
		await cash.fill('1330000');
		await submit.click();
		await page.getByRole('heading', { name: 'Uang belanja tepat pada batas aman' }).waitFor();
		assert.equal(await page.locator('.form-error').count(), 0);
		await shot('pulih');
		await page.getByRole('button', { name: 'Kosongkan isian' }).click();
		assert.equal(await title.innerText(), initial);
		assert.equal(await cash.inputValue(), '');
		await context.tracing.stop({ path: evidence + '/' + width + '-trace.zip' });
		await context.close();
		console.log('Alur kas lulus pada lebar ' + width + ' px');
	}
} finally {
	await browser.close();
}
