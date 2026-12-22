import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve('out');
const fixturePath = resolve('../tests/fixtures/b-03/alerts.json');
const fixtureJson = readFileSync(fixturePath, 'utf8');
const evidence = resolve('../artifacts/quality/public/b-03');
mkdirSync(evidence, { recursive: true });

// Bangun harness uji terisolasi di memori dari komponen produksi + fixture B-03.
// Tidak ada kode uji atau data sintetis yang dimasukkan ke build produksi (out/).
async function buildHarnessBundle() {
	const cssBase = readFileSync(resolve('src/lib/styles/base.css'), 'utf8');
	const cssTokens = readFileSync(resolve('src/lib/styles/tokens.css'), 'utf8');
	const cssComponents = readFileSync(resolve('src/lib/components/components.css'), 'utf8');

	const entrySource = `
		import React from 'react';
		import { createRoot } from 'react-dom/client';
		import { EarlyWarningList } from '@/lib/components/EarlyWarningList';
		const fixture = ${fixtureJson};
		const params = new URLSearchParams(window.location.search);
		const mode = params.get('mode') || 'ready';
		const initialRiskId = params.get('risiko') || undefined;
		const mixedReadAlerts = fixture.alerts.map((alert, index) =>
			index === 0 ? { ...alert, read: true } : alert
		);
		const data =
			mode === 'error'
				? { state: 'error', alerts: [] }
				: mode === 'empty'
					? { state: 'empty', alerts: [] }
					: mode === 'mixed-read'
						? { state: 'ready', alerts: mixedReadAlerts, risks: fixture.risks }
						: { state: 'ready', alerts: fixture.alerts, risks: fixture.risks };
		createRoot(document.getElementById('app')).render(
			React.createElement(
				'main',
				{ className: 'shell-main arsa-container' },
				React.createElement('h1', { className: 'summary-title' }, 'Peringatan dini usaha'),
				React.createElement(EarlyWarningList, {
					data,
					initialRiskId,
					onRetry: mode === 'error' ? () => { window.location.href = 'http://arsa.test/fixture'; } : undefined
				})
			)
		);
	`;

	const nextLinkShim = `
		import React from 'react';
		export default function Link({ href, children, ...rest }) {
			return React.createElement('a', { href: typeof href === 'string' ? href : '/', ...rest }, children);
		}
	`;

	const result = await build({
		stdin: {
			contents: entrySource,
			resolveDir: resolve('.'),
			loader: 'tsx'
		},
		bundle: true,
		write: false,
		format: 'iife',
		platform: 'browser',
		jsx: 'automatic',
		alias: {
			'@': resolve('src'),
			$lib: resolve('src/lib')
		},
		plugins: [
			{
				name: 'next-link-shim',
				setup(builder) {
					builder.onResolve({ filter: /^next\/link$/ }, () => ({
						path: 'next-link-shim',
						namespace: 'shim'
					}));
					builder.onLoad({ filter: /.*/, namespace: 'shim' }, () => ({
						contents: nextLinkShim,
						loader: 'js',
						resolveDir: resolve('.')
					}));
				}
			}
		]
	});

	const script = result.outputFiles[0].text;
	return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Peringatan dini — ARSA</title>
<style>${cssTokens}\n${cssBase}\n${cssComponents}</style>
</head>
<body>
<div id="app"></div>
<script>${script}</script>
</body>
</html>`;
}

const harnessHtml = await buildHarnessBundle();
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });

try {
	for (const width of [320, 1440]) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		const page = await context.newPage();
		page.setDefaultTimeout(8000);
		const pageErrors = [];
		page.on('pageerror', (err) => pageErrors.push(err.message));

		await page.route('**/*', async (route) => {
			const url = new URL(route.request().url());
			if (url.origin !== 'http://arsa.test') {
				return route.fulfill({ status: 404, body: '' });
			}
			if (url.pathname === '/fixture') {
				return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: harnessHtml });
			}
			const path = url.pathname === '/' ? '/index.html' : url.pathname;
			const file = resolve(root, '.' + path);
			if (!file.startsWith(root + sep) || !existsSync(file)) {
				return route.fulfill({ status: 404, body: '' });
			}
			return route.fulfill({ path: file });
		});

		// 1) Verifikasi halaman produksi /risiko bersih dari data sintetis
		await page.goto('http://arsa.test/risiko.html', { waitUntil: 'networkidle' });
		const prodText = await page.locator('body').innerText();
		assert(prodText.includes('Belum ada peringatan'), 'Keadaan kosong produksi tampil');
		assert(!prodText.includes('Rp30.000'), 'Data sintetis tidak boleh bocor ke produksi');
		assert(!prodText.includes('Bu Sari'), 'Nama usaha sintetis tidak boleh bocor ke produksi');
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await page.screenshot({ path: `${evidence}/${width}-prod-kosong.png`, fullPage: true });

		// 1b) Verifikasi halaman nyata /risiko.html membaca parameter ?risiko= (termasuk input berbahaya)
		await page.goto('http://arsa.test/risiko.html?risiko=risiko-tidak-ada', { waitUntil: 'networkidle' });
		await page.getByRole('heading', { name: 'Catatan risiko tidak ditemukan' }).waitFor();
		const prodMissingText = await page.locator('body').innerText();
		assert(prodMissingText.includes('Belum ada peringatan'), 'Status kosong produksi tetap jelas');
		assert(!prodMissingText.includes('Rp30.000'), 'Data sintetis tidak boleh bocor ke produksi');
		assert(!prodMissingText.includes('Bu Sari'), 'Nama usaha sintetis tidak boleh bocor ke produksi');
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		assert(
			await page.locator('button, a').evaluateAll((els) =>
				els.every((el) => {
					const rect = el.getBoundingClientRect();
					return rect.width >= 44 && rect.height >= 44;
				})
			),
			'Semua tombol dan tautan pada /risiko.html?risiko=... wajib minimal 44x44 px'
		);
		await page.screenshot({ path: `${evidence}/${width}-prod-risiko-hilang.png`, fullPage: true });
		await page.getByRole('button', { name: 'Kembali ke peringatan' }).click();
		assert.equal(await page.locator('#risiko-terpilih-heading').count(), 0);
		assert.equal(new URL(page.url()).searchParams.has('risiko'), false, 'Query risiko harus dibersihkan saat kembali');
		assert(
			await page.locator('#peringatan-dini-heading').evaluate((el) => document.activeElement === el),
			'Fokus harus kembali ke judul peringatan dini saat ditutup dari parameter URL'
		);

		const encodedScript = encodeURIComponent('<script>alert(1)</script>');
		await page.goto(`http://arsa.test/risiko.html?risiko=${encodedScript}`, { waitUntil: 'networkidle' });
		await page.getByRole('heading', { name: 'Catatan risiko tidak ditemukan' }).waitFor();
		assert(!(await page.locator('body').innerText()).includes('<script>'), 'Parameter berbahaya tidak boleh ditampilkan mentah');

		// 2) Verifikasi komponen produksi dengan fixture terisolasi B-03
		await page.goto('http://arsa.test/fixture', { waitUntil: 'domcontentloaded' });
		await page.getByRole('heading', { name: 'Peringatan dini', exact: true }).waitFor();

		// Deduplikasi: 4 entri fixture -> hanya 3 kartu tampil
		assert.equal(await page.locator('[data-alert-id]').count(), 3);
		const listText = await page.locator('.warning-list').innerText();
		assert(listText.includes('Rp30.000'), 'Kekurangan Rp30.000 harus tampil');
		assert(listText.includes('Digabung dari 2 pemberitahuan serupa'), 'Duplikat harus digabung');
		assert(listText.includes('Selesai'), 'Risiko selesai harus berstatus Selesai');
		assert(listText.includes('Risiko tidak tersedia'), 'Tautan hilang harus berstatus jelas');
		assert(listText.includes('Kembali ke daftar risiko'), 'Jalan kembali harus tersedia');

		// Tanpa gulir mendatar dan target sentuh >= 44x44 px
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		assert(
			await page.locator('button, a').evaluateAll((els) =>
				els.every((el) => {
					const rect = el.getBoundingClientRect();
					return rect.width >= 44 && rect.height >= 44;
				})
			),
			'Semua tombol dan tautan wajib minimal 44x44 px'
		);

		// Fokus keyboard terlihat
		await page.keyboard.press('Tab');
		assert(await page.evaluate(() => Boolean(document.activeElement?.matches(':focus-visible'))));
		await page.screenshot({ path: `${evidence}/${width}-daftar.png`, fullPage: true });

		// Toggle status baca dan pastikan wilayah status memperbarui teks
		const toggleBtn = page.locator('[data-alert-status="aktif"]').getByRole('button', {
			name: 'Tandai sudah dibaca'
		});
		await toggleBtn.click();
		assert.equal(await page.locator('[data-alert-status="aktif"] .read-state').innerText(), 'Sudah dibaca');
		assert(
			(await page.locator('p.sr-only[role="status"]').innerText()).includes('ditandai sudah dibaca')
		);
		await page.locator('[data-alert-status="aktif"]').getByRole('button', {
			name: 'Tandai belum dibaca'
		}).click();
		assert.equal(await page.locator('[data-alert-status="aktif"] .read-state').innerText(), 'Belum dibaca');

		// Buka risiko yang benar & kembali dengan fokus pulih
		const openBtn = page.locator('[data-alert-status="aktif"]').getByRole('button', {
			name: 'Buka risiko'
		});
		await openBtn.click();
		await page.getByRole('heading', { name: 'Harga bahan naik dari Rp6.000 menjadi Rp7.000 per porsi' }).waitFor();
		await page.screenshot({ path: `${evidence}/${width}-risiko-terbuka.png`, fullPage: true });
		await page.getByRole('button', { name: 'Kembali ke peringatan' }).click();
		assert.equal(await page.locator('#risiko-terpilih-heading').count(), 0);
		assert(await openBtn.evaluate((el) => document.activeElement === el), 'Fokus harus kembali ke tombol asal');

		// Verifikasi regresi grup duplikat dengan status baca campuran (lama: true, baru: false)
		await page.goto('http://arsa.test/fixture?mode=mixed-read', { waitUntil: 'domcontentloaded' });
		await page.getByRole('heading', { name: 'Peringatan dini', exact: true }).waitFor();
		assert.equal(await page.locator('[data-alert-id]').count(), 3);
		assert.equal(await page.locator('[data-alert-status="aktif"] .read-state').innerText(), 'Sudah dibaca');
		const mixedHeaderText = await page.locator('.warning-head-row').innerText();
		assert(mixedHeaderText.includes('Tidak ada peringatan aktif baru'), 'Status header tidak boleh menyatakan semua sudah dibaca bila masih ada item non-aktif belum dibaca');
		await page.locator('[data-alert-status="aktif"]').getByRole('button', {
			name: 'Tandai belum dibaca'
		}).click();
		assert.equal(await page.locator('[data-alert-status="aktif"] .read-state').innerText(), 'Belum dibaca');
		assert(
			(await page.locator('.warning-head-row').innerText()).includes('1 belum dibaca'),
			'Hitungan belum dibaca harus bertambah menjadi 1 saat grup duplikat ditandai belum dibaca'
		);
		assert(
			(await page.locator('p.sr-only[role="status"]').innerText()).includes('ditandai belum dibaca')
		);
		await page.locator('[data-alert-status="aktif"]').getByRole('button', {
			name: 'Tandai sudah dibaca'
		}).click();
		assert.equal(await page.locator('[data-alert-status="aktif"] .read-state').innerText(), 'Sudah dibaca');
		await page.locator('[data-alert-status="tidak-tersedia"]').getByRole('button', {
			name: 'Tandai sudah dibaca'
		}).click();
		assert(
			(await page.locator('.warning-head-row').innerText()).includes('Semua sudah dibaca'),
			'Semua sudah dibaca hanya tampil bila seluruh peringatan telah dibaca'
		);

		// Verifikasi pemulihan saat tautan risiko sudah hilang (termasuk pemulihan fokus)
		await page.goto('http://arsa.test/fixture?risiko=risiko-tidak-ada', { waitUntil: 'domcontentloaded' });
		await page.getByRole('heading', { name: 'Catatan risiko tidak ditemukan' }).waitFor();
		assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await page.screenshot({ path: `${evidence}/${width}-risiko-hilang.png`, fullPage: true });
		await page.getByRole('button', { name: 'Kembali ke peringatan' }).click();
		assert.equal(await page.locator('#risiko-terpilih-heading').count(), 0);
		assert(
			await page.locator('#peringatan-dini-heading').evaluate((el) => document.activeElement === el),
			'Fokus harus pindah ke judul peringatan dini bila tidak ada tombol pemicu'
		);

		// Verifikasi keadaan gagal memuat
		await page.goto('http://arsa.test/fixture?mode=error', { waitUntil: 'domcontentloaded' });
		await page.getByText('Gagal memuat').waitFor();
		await page.screenshot({ path: `${evidence}/${width}-gagal.png`, fullPage: true });

		assert.deepEqual(pageErrors, [], `Ditemukan error runtime di halaman: ${pageErrors.join('; ')}`);

		await context.close();
		console.log(`Peringatan dini lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
