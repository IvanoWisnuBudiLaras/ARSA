import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const webDir = process.cwd();
const outDir = path.join(webDir, 'out');
const fixturePath = path.join(webDir, '..', 'tests', 'fixtures', 'c-02', 'simulation-parameters.json');
const evidenceDir = path.join(webDir, '..', 'artifacts', 'quality', 'public', 'c-02');
const chromePath = process.env.CHROME_BIN || undefined;

const fixture = JSON.parse(await fs.readFile(fixturePath, 'utf8'));
await fs.mkdir(evidenceDir, { recursive: true });

function computeResult(params) {
	const revenue = params.unitPrice * params.volume;
	const materialTotal = params.unitMaterialCost * params.volume;
	const fixedCost = fixture.baseline.fixedCost;
	const closingCash = fixture.baseline.openingCash + revenue - materialTotal - fixedCost;
	return {
		parameters: params,
		revenue,
		materialTotal,
		fixedCost,
		closingCash,
		reserveGap: closingCash - fixture.baseline.reserveLimit,
		deltaFromRisk: closingCash - fixture.risk.closingCash,
		deltaFromBaseline: closingCash - fixture.baseline.closingCash
	};
}

const mimeTypes = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.woff2': 'font/woff2'
};

function startServer() {
	return new Promise((resolve) => {
		const server = http.createServer(async (req, res) => {
			const url = new URL(req.url || '/', 'http://127.0.0.1');
			const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
			const candidates = [
				path.join(outDir, pathname),
				path.join(outDir, `${pathname}.html`),
				path.join(outDir, pathname, 'index.html')
			];

			for (const filePath of candidates) {
				try {
					const stat = await fs.stat(filePath);
					if (stat.isFile()) {
						const ext = path.extname(filePath);
						res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
						res.end(await fs.readFile(filePath));
						return;
					}
				} catch {
					// try next candidate
				}
			}

			res.writeHead(404);
			res.end('Not found');
		});
		server.listen(0, '127.0.0.1', () => {
			const address = server.address();
			resolve({ server, port: address.port });
		});
	});
}

const { server, port } = await startServer();
const baseUrl = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({
	executablePath: chromePath,
	headless: true,
	args: ['--no-sandbox', '--disable-setuid-sandbox']
});

try {
	const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
	const page = await context.newPage();

	// Deterministic gate to force the (10500, 100) response to arrive AFTER (10500, 90)
	let releaseSlowResponse = null;
	const slowResponseRequested = new Promise((resolve) => {
		page._markSlowRequested = resolve;
	});
	const slowResponseGate = new Promise((resolve) => {
		releaseSlowResponse = resolve;
	});
	let holdSlowCase = false;

	await page.route('**/api/v1/simulation/parameters', async (route) => {
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify(fixture)
		});
	});

	await page.route('**/api/v1/simulation/recalculate', async (route) => {
		const params = JSON.parse(route.request().postData() || '{}');
		if (holdSlowCase && params.unitPrice === 10500 && params.volume === 100) {
			page._markSlowRequested?.();
			await slowResponseGate;
		}
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify(computeResult(params))
		});
	});

	await page.goto(`${baseUrl}/simulasi/parameter`, { waitUntil: 'networkidle' });
	await page.getByTestId('latest-closing-cash').waitFor({ state: 'visible' });
	assert.equal(
		(await page.getByTestId('latest-closing-cash').textContent())?.trim(),
		'Rp1.200.000'
	);

	// Test all 7 viewports for horizontal overflow
	const widths = [320, 360, 390, 768, 1024, 1280, 1440];
	for (const width of widths) {
		await page.setViewportSize({ width, height: 900 });
		await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		);
		assert.ok(overflow <= 1, `Horizontal overflow detected at ${width}px (${overflow}px)`);
		if (width === 320 || width === 1440) {
			await page.screenshot({
				path: path.join(evidenceDir, `${width}-parameter.png`),
				fullPage: true
			});
		}
	}

	await page.setViewportSize({ width: 1440, height: 900 });

	// Test stale/late response deterministically: hold (10500, 100) until (10500, 90) is visible,
	// then release the older response and verify Rp1.215.000 stays displayed.
	holdSlowCase = true;
	await page.fill('#harga-jual', '10500');
	let slowTimeoutId;
	await Promise.race([
		slowResponseRequested.finally(() => clearTimeout(slowTimeoutId)),
		new Promise((_, reject) => {
			slowTimeoutId = setTimeout(
				() => reject(new Error('Timed out waiting for (10500, 100) request')),
				5000
			);
		})
	]);
	await page.fill('#volume-terjual', '90');
	await page.waitForFunction(
		() => document.querySelector('[data-testid="latest-closing-cash"]')?.textContent?.trim() === 'Rp1.215.000'
	);
	releaseSlowResponse?.();
	await page.waitForTimeout(100);
	assert.equal(
		(await page.getByTestId('latest-closing-cash').textContent())?.trim(),
		'Rp1.215.000',
		'Late/stale response overwrote latest result Rp1.215.000'
	);

	// Test negative & empty validation without changing reference values
	await page.fill('#volume-terjual', '-1');
	await page.getByText('Perkiraan porsi terjual tidak boleh negatif.').waitFor({ state: 'visible' });
	await page.fill('#harga-jual', '');
	await page.getByText('Harga jual per porsi tidak boleh kosong.').waitFor({ state: 'visible' });
	assert.equal(
		(await page.getByTestId('latest-closing-cash').textContent())?.trim(),
		'Rp1.215.000',
		'Invalid input should not overwrite latest valid result'
	);
	await page.screenshot({
		path: path.join(evidenceDir, '1440-validation-error.png'),
		fullPage: true
	});

	// Test restore button
	await page.getByRole('button', { name: 'Pulihkan ke awal' }).click();
	await page.waitForFunction(
		() => document.querySelector('[data-testid="latest-closing-cash"]')?.textContent?.trim() === 'Rp1.200.000'
	);
	assert.equal(await page.inputValue('#harga-jual'), '10000');
	assert.equal(await page.inputValue('#volume-terjual'), '100');
	assert.equal(await page.inputValue('#biaya-bahan'), '7000');

	// Basic keyboard reachability check
	await page.focus('#harga-jual');
	await page.keyboard.press('Tab');
	const focusedId = await page.evaluate(() => document.activeElement?.id || '');
	assert.equal(focusedId, 'volume-terjual', 'Expected Tab to move focus to #volume-terjual');

	await context.close();
	console.log('C-02 simulation-parameters E2E: PASS (7/7 viewports, stale-response guard, validation, restore, keyboard)');
} finally {
	await browser.close();
	server.close();
}
