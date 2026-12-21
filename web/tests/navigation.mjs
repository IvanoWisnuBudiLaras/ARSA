import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('out');
const evidence = resolve('../artifacts/quality/public/core-03');
mkdirSync(evidence, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });

try {
	for (const width of [320, 768]) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		await context.tracing.start({ screenshots: true, snapshots: true });
		const page = await context.newPage();
		page.setDefaultTimeout(8000);
		await page.route('**/*', async (route) => {
			const url = new URL(route.request().url());
			if (url.origin !== 'http://arsa.test') {
				return route.fulfill({ status: 404, body: '' });
			}

			const pathname = decodeURIComponent(url.pathname);
			const directPath = resolve(root, `.${pathname}`);
			const htmlPath = resolve(root, `.${pathname === '/' ? '/index.html' : `${pathname}.html`}`);
			const fallbackPath = resolve(root, './404.html');
			const file = existsSync(directPath)
				? directPath
				: existsSync(htmlPath)
					? htmlPath
					: fallbackPath;
			if (!file.startsWith(root + sep) || !existsSync(file)) {
				return route.fulfill({ status: 404, body: '' });
			}
			return route.fulfill({ path: file, status: file === fallbackPath ? 404 : 200 });
		});

		await page.goto('http://arsa.test/simulasi', { waitUntil: 'networkidle' });
		await page.locator('#jumlah-porsi').fill('100');
		assert.equal(await page.locator('a[aria-current="page"]').innerText(), 'Risiko');
		await page.getByRole('link', { name: 'Buka Risiko' }).focus();
		await page.keyboard.press('Enter');
		await page.waitForURL('**/risiko');
		await page.getByRole('link', { name: 'Buka draf simulasi' }).focus();
		await page.keyboard.press('Enter');
		await page.waitForURL('**/simulasi');
		assert.equal(await page.locator('#jumlah-porsi').inputValue(), '100');
		assert.equal(await page.locator('a[aria-current="page"]').innerText(), 'Risiko');
		await page.waitForFunction(
			() => document.activeElement?.id === 'konten-utama'
		);
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await page.screenshot({
			path: `${evidence}/${width}-draft-kembali.png`,
			fullPage: true
		});

		await page.goto('http://arsa.test/halaman-tidak-tersedia', {
			waitUntil: 'networkidle'
		});
		await page.getByRole('heading', { name: 'Halaman ini tidak tersedia' }).waitFor();
		const recoveryLink = page.getByRole('link', { name: 'Kembali ke Usaha' });
		await recoveryLink.waitFor();
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await page.screenshot({
			path: `${evidence}/${width}-tautan-tidak-tersedia.png`,
			fullPage: true
		});
		await recoveryLink.focus();
		await page.keyboard.press('Enter');
		await page.waitForURL('**/');
		await page.getByRole('heading', { name: 'Mulai dari data usaha minggu ini' }).waitFor();
		await context.tracing.stop({ path: `${evidence}/${width}-trace.zip` });
		await context.close();
		console.log(`Navigasi lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
