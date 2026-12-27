import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('out');
const evidence = resolve('../artifacts/quality/public/core-04');
mkdirSync(evidence, { recursive: true });

const CHALLENGE_A = {
	challenge_id: '00000000-0000-4000-8000-000000000010',
	expires_at: '2026-12-07T08:25:00+07:00'
};
const CHALLENGE_B = {
	challenge_id: '00000000-0000-4000-8000-000000000013',
	expires_at: '2026-12-07T08:26:00+07:00'
};
const SESSION_ACTIVE = {
	user_id: '00000000-0000-4000-8000-000000000001',
	expires_at: '2026-12-07T09:15:00+07:00',
	csrf_token: 'csrf-sintetis-browser'
};
const SESSION_OTHER = {
	user_id: '00000000-0000-4000-8000-000000000002',
	expires_at: '2026-12-07T09:15:00+07:00',
	csrf_token: 'csrf-sintetis-browser-lain'
};
const FIXED_NOW = Date.parse('2026-12-07T08:15:00+07:00');

function serveStatic(pathname) {
	if (pathname === '/') return resolve(root, 'index.html');
	const trimmed = pathname.replace(/\/+$/, '');
	const direct = resolve(root, '.' + trimmed);
	if (direct.startsWith(root + sep) && existsSync(direct) && !direct.endsWith(sep)) {
		return direct;
	}
	const html = resolve(root, '.' + trimmed + '.html');
	if (html.startsWith(root + sep) && existsSync(html)) return html;
	const index = resolve(root, '.' + trimmed + '/index.html');
	if (index.startsWith(root + sep) && existsSync(index)) return index;
	return null;
}

function json(route, body, status = 200) {
	return route.fulfill({
		status,
		contentType: 'application/json',
		body: JSON.stringify(body)
	});
}

async function assertLayoutAndTargets(page) {
	const overflow = await page.evaluate(() => ({
		scrollWidth: document.documentElement.scrollWidth,
		innerWidth: window.innerWidth
	}));
	assert(
		overflow.scrollWidth <= overflow.innerWidth,
		`Overflow horizontal terdeteksi: ${overflow.scrollWidth} > ${overflow.innerWidth}`
	);
	const smallTargets = await page.locator('input,button,a').evaluateAll(els =>
		els
			.filter(el => {
				const rect = el.getBoundingClientRect();
				return rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44);
			})
			.map(el => ({
				tag: el.tagName,
				text: (el.textContent || '').trim(),
				w: el.getBoundingClientRect().width,
				h: el.getBoundingClientRect().height
			}))
	);
	assert.deepEqual(smallTargets, [], `Target sentuh < 44px: ${JSON.stringify(smallTargets)}`);
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });

try {
	for (const width of [320, 1440]) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		await context.tracing.start({ screenshots: true, snapshots: true });
		const page = await context.newPage();
		page.setDefaultTimeout(10000);
		await page.addInitScript((fixedNow) => {
			const RealDate = Date;
			class FixedDate extends RealDate {
				constructor(...args) {
					super(...(args.length > 0 ? args : [fixedNow]));
				}

				static now() {
					return fixedNow;
				}
			}
			window.Date = FixedDate;
		}, FIXED_NOW);

		let sessionState = null;
		let challengeHandler = null;
		let verifyHandler = null;
		let deleteHandler = null;
		const requestLog = [];

		await page.route('**/*', async route => {
			const req = route.request();
			const url = new URL(req.url());
			if (url.origin !== 'http://arsa.test') {
				return route.fulfill({ status: 404, body: '' });
			}

			if (url.pathname === '/v1/session' && req.method() === 'GET') {
				requestLog.push({ method: 'GET', path: url.pathname });
				if (!sessionState) {
					return json(route, { code: 'UNAUTHENTICATED', message: 'Sesi diperlukan.' }, 401);
				}
				return json(route, sessionState, 200);
			}
			if (url.pathname === '/v1/session' && req.method() === 'DELETE') {
				requestLog.push({
					method: 'DELETE',
					path: url.pathname,
					csrf: req.headers()['x-csrf-token'] ?? ''
				});
				if (deleteHandler) return deleteHandler(route, req);
				return route.fulfill({ status: 204 });
			}
			if (url.pathname === '/v1/auth/challenges' && req.method() === 'POST') {
				requestLog.push({
					method: 'POST',
					path: url.pathname,
					body: req.postDataJSON(),
					idempotencyKey: req.headers()['idempotency-key'] ?? ''
				});
				if (challengeHandler) return challengeHandler(route, req);
				return json(route, CHALLENGE_A, 202);
			}
			if (url.pathname === '/v1/auth/verify' && req.method() === 'POST') {
				requestLog.push({
					method: 'POST',
					path: url.pathname,
					body: req.postDataJSON(),
					idempotencyKey: req.headers()['idempotency-key'] ?? ''
				});
				if (verifyHandler) return verifyHandler(route, req);
				sessionState = SESSION_ACTIVE;
				return json(route, SESSION_ACTIVE, 200);
			}

			const file = serveStatic(url.pathname);
			if (!file) return route.fulfill({ status: 404, body: '' });
			return route.fulfill({ path: file });
		});

		async function shot(name) {
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
			await page.screenshot({ path: `${evidence}/${width}-${name}.png`, fullPage: true });
		}

		// 1. Halaman /masuk anonim: nav Usaha tidak aktif, aksi akun hanya Masuk & Daftar.
		await page.goto('http://arsa.test/masuk', { waitUntil: 'networkidle' });
		assert.equal(await page.locator('.nav-link.is-active').count(), 0);
		assert.equal(await page.locator('.auth-links a', { hasText: 'Masuk' }).count(), 1);
		assert.equal(await page.locator('.auth-links a', { hasText: 'Daftar' }).count(), 1);
		assert.equal(await page.locator('.auth-links a', { hasText: 'Keluar' }).count(), 0);
		await assertLayoutAndTargets(page);
		await shot('masuk');

		// 2. Validasi alamat kosong & format salah memfokuskan #email dengan 0 POST.
		const beforeValidation = requestLog.filter(r => r.path === '/v1/auth/challenges').length;
		await page.getByRole('button', { name: 'Kirim kode masuk' }).click();
		await page.locator('#email-error').waitFor();
		await page.waitForFunction(() => document.activeElement?.id === 'email');
		await page.locator('#email').fill('bukan-email');
		await page.getByRole('button', { name: 'Kirim kode masuk' }).click();
		await page.waitForFunction(() => document.activeElement?.id === 'email');
		assert.equal(requestLog.filter(r => r.path === '/v1/auth/challenges').length, beforeValidation);

		// 3. Submit ganda saat POST tertunda hanya mengirim 1 POST.
		let releaseChallengeA;
		challengeHandler = async route => {
			await new Promise(res => {
				releaseChallengeA = res;
			});
			return json(route, CHALLENGE_A, 202);
		};
		await page.locator('#email').fill('pemilik@example.invalid');
		await page.locator('form.auth-form').first().evaluate(form => {
			form.requestSubmit();
			form.requestSubmit();
		});
		await page.waitForFunction(() => Boolean(document.querySelector('button[type="submit"]:disabled')));
		assert.equal(requestLog.filter(r => r.path === '/v1/auth/challenges').length, 1);
		releaseChallengeA();
		await page.locator('#kode').waitFor();
		await assertLayoutAndTargets(page);
		await shot('otp');

		// 4. Ubah alamat ke B membatalkan challenge A & mengizinkan challenge B.
		await page.locator('#email').fill('pencatat@example.invalid');
		assert.equal(await page.locator('#kode').count(), 0);
		challengeHandler = route => json(route, CHALLENGE_B, 202);
		await page.getByRole('button', { name: 'Kirim kode masuk' }).click();
		await page.locator('#kode').waitFor();
		assert(await page.locator('.auth-target-email').innerText().then(t => t.includes('pencatat@example.invalid')));

		// 5. Payload verifikasi 200 HTML tidak menavigasi ke /.
		verifyHandler = route =>
			route.fulfill({ status: 200, contentType: 'text/html', body: '<html>fallback</html>' });
		await page.locator('#kode').fill('123456');
		await page.getByRole('button', { name: 'Lanjutkan' }).click();
		await page.locator('#kode-error').waitFor();
		assert(page.url().includes('/masuk'));
		const verifyCallsAfterHtml = requestLog.filter(r => r.path === '/v1/auth/verify');
		assert.equal(verifyCallsAfterHtml.length, 1);

		// 6. Gangguan jaringan memunculkan pesan Indonesia aman tanpa "Failed to fetch" dan memakai ulang Idempotency-Key.
		verifyHandler = route => route.abort('failed');
		await page.getByRole('button', { name: 'Lanjutkan' }).click();
		await page.waitForFunction(() => {
			const el = document.querySelector('#kode-error');
			return Boolean(el && !el.textContent?.includes('tidak dapat dibaca'));
		});
		const netErrorText = await page.locator('#kode-error').innerText();
		assert(!netErrorText.toLowerCase().includes('failed to fetch'));
		const verifyCallsAfterNet = requestLog.filter(r => r.path === '/v1/auth/verify');
		assert.equal(verifyCallsAfterNet.length, 2);
		assert.equal(
			verifyCallsAfterNet[1].idempotencyKey,
			verifyCallsAfterNet[0].idempotencyKey
		);

		// 7. 422 CODE_EXPIRED membersihkan OTP dan challenge sambil mempertahankan email.
		verifyHandler = route =>
			json(
				route,
				{
					code: 'CODE_EXPIRED',
					message: 'expired',
					request_id: '00000000-0000-4000-8000-000000000091'
				},
				422
			);
		await page.getByRole('button', { name: 'Lanjutkan' }).click();
		await page.locator('#email-error').waitFor();
		assert.equal(await page.locator('#kode').count(), 0);
		assert.equal(await page.locator('#email').inputValue(), 'pencatat@example.invalid');
		await shot('pemulihan');

		// 8. Masuk normal: verify 200 + GET /session 200 -> navigasi ke / dengan aksi Keluar.
		challengeHandler = route => json(route, CHALLENGE_B, 202);
		verifyHandler = route => {
			sessionState = SESSION_ACTIVE;
			return json(route, SESSION_ACTIVE, 200);
		};
		await page.getByRole('button', { name: 'Kirim kode masuk' }).click();
		await page.locator('#kode').waitFor();
		await page.locator('#kode').fill('654321');
		await page.getByRole('button', { name: 'Lanjutkan' }).click();
		await page.waitForURL('http://arsa.test/');
		await page.locator('.auth-links a', { hasText: 'Keluar' }).waitFor();
		assert.equal(await page.locator('.auth-links a', { hasText: 'Masuk' }).count(), 0);
		await assertLayoutAndTargets(page);
		await page.goto('http://arsa.test/simulasi', { waitUntil: 'networkidle' });
		await page.locator('#jumlah-porsi').fill('100');
		await page.goto('http://arsa.test/risiko', { waitUntil: 'networkidle' });
		await page.getByRole('link', { name: 'Buka draf simulasi' }).waitFor();
		await page.getByRole('link', { name: 'Buka draf simulasi' }).click();
		await page.waitForURL('**/simulasi');
		assert.equal(await page.locator('#jumlah-porsi').inputValue(), '100');

		// 9. Halaman /keluar: membuka rute mengirim 0 DELETE; gagal jaringan menampilkan tombol retry dengan CSRF asli tanpa GET baru.
		const deletesBeforeOpen = requestLog.filter(r => r.method === 'DELETE').length;
		await page.locator('.auth-links a', { hasText: 'Keluar' }).click();
		await page.waitForURL('http://arsa.test/keluar');
		await page.getByRole('button', { name: 'Keluar sekarang' }).waitFor();
		assert.equal(requestLog.filter(r => r.method === 'DELETE').length, deletesBeforeOpen);
		await assertLayoutAndTargets(page);
		await shot('keluar');

		deleteHandler = route => route.abort('failed');
		await page.getByRole('button', { name: 'Keluar sekarang' }).click();
		await page.getByRole('button', { name: 'Coba keluar lagi' }).waitFor();
		const getsBeforeRetry = requestLog.filter(r => r.method === 'GET' && r.path === '/v1/session').length;

		deleteHandler = route => {
			sessionState = null;
			return route.fulfill({ status: 204 });
		};
		await page.getByRole('button', { name: 'Coba keluar lagi' }).click();
		await page.waitForURL('http://arsa.test/masuk');
		await page.locator('.auth-links a', { hasText: 'Masuk' }).waitFor();
		const getsAfterRetry = requestLog.filter(r => r.method === 'GET' && r.path === '/v1/session').length;
		assert.equal(getsAfterRetry, getsBeforeRetry);
		const deleteCalls = requestLog.filter(r => r.method === 'DELETE');
		assert.equal(deleteCalls.length, 2);
		assert.equal(deleteCalls[0].csrf, SESSION_ACTIVE.csrf_token);
		assert.equal(deleteCalls[1].csrf, SESSION_ACTIVE.csrf_token);

		// 10. Draf akun sebelumnya tidak muncul ketika pemilik lain masuk di tab yang sama.
		challengeHandler = route => json(route, CHALLENGE_B, 202);
		verifyHandler = route => {
			sessionState = SESSION_OTHER;
			return json(route, SESSION_OTHER, 200);
		};
		await page.locator('#email').fill('pemilik-lain@example.invalid');
		await page.getByRole('button', { name: 'Kirim kode masuk' }).click();
		await page.locator('#kode').waitFor();
		await page.locator('#kode').fill('654322');
		await page.getByRole('button', { name: 'Lanjutkan' }).click();
		await page.waitForURL('http://arsa.test/');
		await page.goto('http://arsa.test/simulasi', { waitUntil: 'networkidle' });
		await page.locator('.auth-links a', { hasText: 'Keluar' }).waitFor();
		assert.equal(await page.locator('#jumlah-porsi').inputValue(), '');

		// 11. Navigasi keyboard & halaman /daftar tanpa overflow.
		await page.goto('http://arsa.test/daftar', { waitUntil: 'networkidle' });
		assert.equal(await page.locator('.nav-link.is-active').count(), 0);
		await assertLayoutAndTargets(page);
		for (let i = 0; i < 12 && !(await page.locator('#email').evaluate(el => el === document.activeElement)); i++) {
			await page.keyboard.press('Tab');
		}
		assert(await page.locator('#email').evaluate(el => el.matches(':focus-visible')));

		// 12. Unmount saat verifikasi tertunda tidak memicu navigasi ke /.
		let releaseVerify;
		verifyHandler = async route => {
			await new Promise(res => {
				releaseVerify = res;
			});
			sessionState = SESSION_ACTIVE;
			return json(route, SESSION_ACTIVE, 200).catch(() => {});
		};
		await page.locator('#email').fill('pemilik@example.invalid');
		await page.getByRole('button', { name: 'Kirim kode masuk' }).click();
		await page.locator('#kode').waitFor();
		await page.locator('#kode').fill('112233');
		await page.getByRole('button', { name: 'Lanjutkan' }).click();
		await page.goto('http://arsa.test/masuk', { waitUntil: 'networkidle' });
		releaseVerify?.();
		await page.waitForTimeout(250);
		assert(page.url().includes('/masuk'));

		await context.tracing.stop({ path: `${evidence}/${width}-trace.zip` });
		await context.close();
		console.log(`Alur autentikasi lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
