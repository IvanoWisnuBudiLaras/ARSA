import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, realpathSync, rmSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const root = resolve('out');
const realRoot = realpathSync(root);
const fallbackPath = resolve(realRoot, '404.html');
const evidence = resolve('../artifacts/quality/public/core-03');
mkdirSync(evidence, { recursive: true });
for (const entry of readdirSync(evidence)) {
	rmSync(resolve(evidence, entry), { recursive: true, force: true });
}

if (process.argv.includes('--fail-before-first-screenshot')) {
	throw new Error('Kegagalan uji sebelum screenshot pertama');
}

const { chromium } = await import('playwright-core');

function safeFileCandidate(candidate) {
	if (!candidate.startsWith(realRoot + sep) || !existsSync(candidate)) {
		return null;
	}
	try {
		if (!statSync(candidate).isFile()) return null;
		const resolvedCandidate = realpathSync(candidate);
		if (!resolvedCandidate.startsWith(realRoot + sep)) return null;
		return resolvedCandidate;
	} catch {
		return null;
	}
}

function resolveExportFile(rawPathname) {
	let pathname;
	try {
		pathname = decodeURIComponent(rawPathname);
	} catch {
		return { file: safeFileCandidate(fallbackPath), status: 404 };
	}

	if (
		!pathname.startsWith('/') ||
		pathname.startsWith('//') ||
		pathname.includes('\0') ||
		pathname.includes('\\')
	) {
		return { file: safeFileCandidate(fallbackPath), status: 404 };
	}

	if (pathname === '/') {
		const indexFile = safeFileCandidate(resolve(realRoot, 'index.html'));
		return indexFile
			? { file: indexFile, status: 200 }
			: { file: safeFileCandidate(fallbackPath), status: 404 };
	}

	const trimmed = pathname.replace(/\/+$/, '');
	if (trimmed === '') {
		return { file: safeFileCandidate(fallbackPath), status: 404 };
	}

	const candidates = [
		resolve(realRoot, `.${pathname}`),
		resolve(realRoot, `.${trimmed}.html`),
		resolve(realRoot, `.${trimmed}/index.html`)
	];
	for (const candidate of candidates) {
		const file = safeFileCandidate(candidate);
		if (file) {
			return { file, status: file === fallbackPath ? 404 : 200 };
		}
	}

	return { file: safeFileCandidate(fallbackPath), status: 404 };
}

// Verifikasi pemetaan berkas statis sebelum membuka browser.
assert.deepEqual(resolveExportFile('/'), { file: resolve(realRoot, 'index.html'), status: 200 });
assert.deepEqual(resolveExportFile('/risiko'), { file: resolve(realRoot, 'risiko.html'), status: 200 });
assert.deepEqual(resolveExportFile('/risiko/'), { file: resolve(realRoot, 'risiko.html'), status: 200 });
assert.deepEqual(resolveExportFile('/simulasi'), { file: resolve(realRoot, 'simulasi.html'), status: 200 });
assert.deepEqual(resolveExportFile('/simulasi/'), { file: resolve(realRoot, 'simulasi.html'), status: 200 });
assert.deepEqual(resolveExportFile('/rencana'), { file: resolve(realRoot, 'rencana.html'), status: 200 });
assert.deepEqual(resolveExportFile('/rencana/'), { file: resolve(realRoot, 'rencana.html'), status: 200 });
assert.deepEqual(resolveExportFile('/halaman-tidak-tersedia'), { file: fallbackPath, status: 404 });
assert.deepEqual(resolveExportFile('/../package.json'), { file: fallbackPath, status: 404 });
assert.deepEqual(resolveExportFile('/%2e%2e/package.json'), { file: fallbackPath, status: 404 });
assert.deepEqual(resolveExportFile('/%E0%A4%A'), { file: fallbackPath, status: 404 });
assert.deepEqual(resolveExportFile('/null%00byte'), { file: fallbackPath, status: 404 });
assert.deepEqual(resolveExportFile('/\\etc/passwd'), { file: fallbackPath, status: 404 });
assert.deepEqual(resolveExportFile('//risiko'), { file: fallbackPath, status: 404 });
assert.deepEqual(resolveExportFile('/_next'), { file: fallbackPath, status: 404 });

async function assertTouchTargets(page, label) {
	const invalid = await page.locator('input, button, a').evaluateAll((els) =>
		els
			.filter((el) => el.getClientRects().length > 0 && !el.classList.contains('skip-link'))
			.filter((el) => el.offsetWidth < 44 || el.offsetHeight < 44)
			.map((el) => ({
				tag: el.tagName,
				text: el.textContent?.trim() || el.id,
				w: el.offsetWidth,
				h: el.offsetHeight
			}))
	);
	assert.deepEqual(invalid, [], `Target sentuh kurang dari 44x44 px di ${label}`);
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });

try {
	for (const width of [320, 768, 1440]) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		await context.tracing.start({ screenshots: true, snapshots: true });
		const page = await context.newPage();
		page.setDefaultTimeout(8000);

		const pageErrors = [];
		const unexpectedConsoleErrors = [];
		let allowNotFoundConsole = false;
		let expectedUnauthorizedResponses = 0;
		page.on('pageerror', (error) => pageErrors.push(error.message));
		page.on('console', (message) => {
			if (message.type() !== 'error') return;
			const text = message.text();
			if (allowNotFoundConsole && text.includes('404')) return;
			if (text.includes('401 (Unauthorized)') && expectedUnauthorizedResponses > 0) {
				expectedUnauthorizedResponses -= 1;
				return;
			}
			unexpectedConsoleErrors.push(text);
		});

		await page.route('**/*', async (route) => {
			const request = route.request();
			const url = new URL(request.url());
			if (url.origin !== 'http://arsa.test') {
				return route.fulfill({ status: 404, body: '' });
			}
			if (url.pathname === '/v1/session' && request.method() === 'GET') {
				expectedUnauthorizedResponses += 1;
				return route.fulfill({
					status: 401,
					contentType: 'application/json',
					body: JSON.stringify({ code: 'UNAUTHENTICATED', message: 'Sesi diperlukan.' })
				});
			}
			const { file, status } = resolveExportFile(url.pathname);
			if (!file) {
				return route.fulfill({ status: 404, body: '' });
			}
			return route.fulfill({ path: file, status });
		});

		// 1. Muat langsung Beranda `/` dan uji pemertahanan draf Usaha saat pindah layar.
		const homeResponse = await page.goto('http://arsa.test/', { waitUntil: 'networkidle' });
		assert.equal(homeResponse?.status(), 200, 'Muat langsung / harus berstatus 200');
		await page.getByRole('heading', { name: 'Mulai dari data usaha minggu ini' }).waitFor();
		assert.equal(await page.locator('.main-nav:visible a[aria-current="page"]').innerText(), 'Usaha');
		assert.equal(await page.locator('.main-nav:visible').count(), 1);
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await assertTouchTargets(page, `/${width}`);

		if (width < 768) {
			const mobileNav = page.locator('.main-nav-mobile');
			assert.equal(
				await mobileNav.evaluate((nav) => getComputedStyle(nav).position),
				'fixed',
				'Navigasi utama harus tetap terjangkau di ponsel'
			);
			await page.locator('#saldo-awal').focus();
			assert.equal(
				await mobileNav.evaluate((nav) => getComputedStyle(nav).position),
				'static',
				'Navigasi harus mengalir bersama konten saat papan ketik dibuka'
			);
			await page.locator('#saldo-awal').evaluate((input) => input.blur());
			assert.equal(
				await mobileNav.evaluate((nav) => getComputedStyle(nav).position),
				'fixed',
				'Navigasi harus kembali ke tepi layar setelah isian kehilangan fokus'
			);
			await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
			assert(
				await page.evaluate(() => {
					const footer = document.querySelector('.shell-footer')?.getBoundingClientRect();
					const nav = document.querySelector('.main-nav-mobile')?.getBoundingClientRect();
					return Boolean(footer && nav && footer.bottom <= nav.top + 1);
				}),
				'Navigasi bawah tidak boleh menutupi footer'
			);
			await page.evaluate(() => window.scrollTo(0, 0));
		}

		// Pastikan scroll-padding-top melindungi konten di bawah header melekat.
		assert(
			await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) > 0),
			'scroll-padding-top harus aktif untuk header melekat'
		);

		await page.locator('#saldo-awal').fill('1300000');
		await page.locator('#batas-aman').fill('1230000');
		await page.locator('#biaya-tetap').fill('100000');
		await page.getByRole('button', { name: 'Hitung sisa uang' }).click();
		await page.getByRole('heading', { name: 'Uang belanja kurang Rp30.000 dari batas aman' }).waitFor();
		await page
			.locator('.main-nav:visible')
			.getByRole('link', { name: 'Risiko', exact: true })
			.click();
		await page.waitForURL('**/risiko');
		assert.equal(await page.locator('.main-nav:visible a[aria-current="page"]').innerText(), 'Risiko');
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await assertTouchTargets(page, `/risiko ${width}`);
		await page
			.locator('.main-nav:visible')
			.getByRole('link', { name: 'Rencana', exact: true })
			.click();
		await page.waitForURL('**/rencana');
		assert.equal(await page.locator('.main-nav:visible a[aria-current="page"]').innerText(), 'Rencana');
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await assertTouchTargets(page, `/rencana ${width}`);
		await page
			.locator('.main-nav:visible')
			.getByRole('link', { name: 'Usaha', exact: true })
			.click();
		await page.waitForURL('**/');
		assert.equal(await page.locator('#saldo-awal').inputValue(), '1300000');
		assert.equal(await page.locator('#batas-aman').inputValue(), '1230000');
		assert.equal(await page.locator('#biaya-tetap').inputValue(), '100000');
		await page.getByRole('heading', { name: 'Uang belanja kurang Rp30.000 dari batas aman' }).waitFor();
		await page.getByRole('button', { name: 'Kosongkan isian' }).click();

		// 2. Uji alur trailing slash `/risiko/`.
		const trailingSlashResponse = await page.goto('http://arsa.test/risiko/', {
			waitUntil: 'networkidle'
		});
		assert.equal(trailingSlashResponse?.status(), 200, '/risiko/ harus berstatus 200');
		assert.equal(await page.locator('.main-nav:visible a[aria-current="page"]').innerText(), 'Risiko');

		// 3. Uji draf 100 porsi: Simulasi -> Risiko -> Simulasi, Back, reload, validasi, dan hapus.
		const simulasiResponse = await page.goto('http://arsa.test/simulasi', {
			waitUntil: 'networkidle'
		});
		assert.equal(simulasiResponse?.status(), 200, '/simulasi harus berstatus 200');
		await page.locator('#jumlah-porsi').fill('100');
		assert.equal(await page.locator('.main-nav:visible a[aria-current="page"]').innerText(), 'Risiko');
		await assertTouchTargets(page, `/simulasi ${width}`);
		await page.getByRole('link', { name: 'Buka Risiko' }).focus();
		await page.keyboard.press('Enter');
		await page.waitForURL('**/risiko');
		await page.getByRole('heading', { name: 'Peringatan dini', exact: true }).waitFor();
		await page.getByText('Belum ada peringatan', { exact: true }).waitFor();
		await page.getByRole('link', { name: 'Buka draf simulasi' }).waitFor();
		await page.getByRole('link', { name: 'Buka draf simulasi' }).focus();
		await page.keyboard.press('Enter');
		await page.waitForURL('**/simulasi');
		assert.equal(await page.locator('#jumlah-porsi').inputValue(), '100');
		assert.equal(await page.locator('.main-nav:visible a[aria-current="page"]').innerText(), 'Risiko');
		await page.waitForFunction(() => document.activeElement?.id === 'konten-utama');
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await page.screenshot({
			path: `${evidence}/${width}-draft-kembali.png`,
			fullPage: true
		});

		// Uji tombol kembali browser mempertahankan draf.
		await page.getByRole('link', { name: 'Buka Risiko' }).click();
		await page.waitForURL('**/risiko');
		await page.goBack();
		await page.waitForURL('**/simulasi');
		assert.equal(await page.locator('#jumlah-porsi').inputValue(), '100');

		// Uji pemulihan setelah muat ulang dalam tab yang sama.
		await page.reload({ waitUntil: 'networkidle' });
		await page.waitForFunction(
			() => document.getElementById('jumlah-porsi')?.value === '100'
		);

		// Uji validasi input draf yang tidak valid.
		for (const invalid of ['-1', '1.5', '9007199254740992']) {
			await page.locator('#jumlah-porsi').fill(invalid);
			assert.equal(await page.locator('#jumlah-porsi').getAttribute('aria-invalid'), 'true');
			await page.locator('.field-error[role="alert"]').waitFor();
		}
		await page.locator('#jumlah-porsi').fill('100');
		assert.equal(await page.locator('#jumlah-porsi').getAttribute('aria-invalid'), 'false');
		assert.equal(await page.locator('.field-error').count(), 0);

		// Uji tombol hapus draf mengosongkan nilai, mengembalikan fokus, dan membersihkan storage.
		await page.getByRole('button', { name: 'Hapus draf' }).click();
		assert.equal(await page.locator('#jumlah-porsi').inputValue(), '');
		assert.equal(await page.evaluate(() => document.activeElement?.id), 'jumlah-porsi');
		await page.reload({ waitUntil: 'networkidle' });
		assert.equal(await page.locator('#jumlah-porsi').inputValue(), '');

		// 4. Uji tautan tidak tersedia: status 404, tidak ada nav aktif palsu, kembali ke `/` berhasil.
		allowNotFoundConsole = true;
		const notFoundResponse = await page.goto('http://arsa.test/halaman-tidak-tersedia', {
			waitUntil: 'networkidle'
		});
		assert.equal(notFoundResponse?.status(), 404, 'Rute tak dikenal harus berstatus 404');
		await page.getByRole('heading', { name: 'Halaman ini tidak tersedia' }).waitFor();
		assert.equal(
			await page.locator('.main-nav:visible a[aria-current="page"]').count(),
			0,
			'Halaman tidak tersedia tidak boleh menandai bagian navigasi sebagai aktif'
		);
		const recoveryLink = page.getByRole('link', { name: 'Kembali ke Usaha' });
		await recoveryLink.waitFor();
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await assertTouchTargets(page, `/halaman-tidak-tersedia ${width}`);
		await page.screenshot({
			path: `${evidence}/${width}-tautan-tidak-tersedia.png`,
			fullPage: true
		});
		await recoveryLink.focus();
		await page.keyboard.press('Enter');
		await page.waitForURL('**/');
		await page.getByRole('heading', { name: 'Mulai dari data usaha minggu ini' }).waitFor();
		assert.equal(await page.locator('.main-nav:visible a[aria-current="page"]').innerText(), 'Usaha');
		allowNotFoundConsole = false;

		assert.deepEqual(pageErrors, [], `Kesalahan JS pada lebar ${width} px`);
		assert.deepEqual(
			unexpectedConsoleErrors,
			[],
			`Kesalahan console tak terduga pada lebar ${width} px`
		);

		await context.tracing.stop({ path: `${evidence}/${width}-trace.zip` });
		await context.close();
		console.log(`Navigasi lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
