import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('out');
const evidence = resolve('../artifacts/quality/public/a-01');
const fixturePath = resolve('../tests/fixtures/a-01/onboarding.json');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));

mkdirSync(evidence, { recursive: true });

// Pastikan artefak HTML produksi bebas dari data sintetis atau kontrol pengembangan.
const onboardingHtmlPath = resolve(root, 'onboarding.html');
assert(existsSync(onboardingHtmlPath), 'out/onboarding.html tidak ditemukan. Jalankan npm run build.');
const onboardingHtml = readFileSync(onboardingHtmlPath, 'utf8');
assert(onboardingHtml.includes('lang="id"'), 'onboarding.html wajib memiliki lang="id"');
for (const forbidden of [
	'Warung Nasi Sintetis',
	'Nasi Campur',
	'Pasar Induk Sintetis',
	'Beras dan lauk',
	'lorem ipsum',
	'debug-panel',
	'mock-api',
	'tombol uji',
	'1230000',
	'1000000'
]) {
	assert(
		!onboardingHtml.toLowerCase().includes(forbidden.toLowerCase()),
		`Kebocoran konten non-produksi pada out/onboarding.html: ${forbidden}`
	);
}

const chromeBin = process.env.CHROME_BIN;
assert(chromeBin && existsSync(chromeBin), 'CHROME_BIN wajib menunjuk ke binary Chromium yang tersedia.');

const browser = await chromium.launch({ executablePath: chromeBin });

async function checkLayout(page, label) {
	const overflow = await page.evaluate(() => ({
		scrollWidth: document.documentElement.scrollWidth,
		innerWidth: window.innerWidth
	}));
	assert(
		overflow.scrollWidth <= overflow.innerWidth,
		`Horizontal overflow terdeteksi pada ${label}: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
	);

	const smallTargets = await page
		.locator('button, a, select, input:not([type=checkbox]), label.checkbox-row')
		.evaluateAll((els) =>
			els
				.filter((el) => el.offsetParent !== null)
				.map((el) => {
					const rect = el.getBoundingClientRect();
					return {
						tag: el.tagName,
						text: (el.textContent || el.getAttribute('id') || '').trim().slice(0, 40),
						w: Math.round(rect.width),
						h: Math.round(rect.height)
					};
				})
				.filter((item) => item.w < 44 || item.h < 44)
		);
	assert.equal(
		smallTargets.length,
		0,
		`Target sentuh < 44px ditemukan pada ${label}: ${JSON.stringify(smallTargets)}`
	);
}

try {
	const profile = fixture.profile;
	const product = profile.products[0];
	const ingredient = product.ingredients[0];
	const supplier = profile.suppliers[0];

	for (const width of [320, 1440]) {
		const context = await browser.newContext({ viewport: { width, height: 900 } });
		const page = await context.newPage();
		page.setDefaultTimeout(10000);

		await page.route('**/*', async (route) => {
			const url = new URL(route.request().url());
			let reqPath = url.pathname;
			if (reqPath === '/') reqPath = '/index.html';
			else if (reqPath === '/onboarding' || reqPath === '/onboarding/') reqPath = '/onboarding.html';
			else if (reqPath === '/risiko') reqPath = '/risiko.html';
			else if (reqPath === '/rencana') reqPath = '/rencana.html';
			const file = resolve(root, '.' + reqPath);
			if (url.origin !== 'http://arsa.test' || !file.startsWith(root + sep) || !existsSync(file)) {
				return route.fulfill({ status: 404, body: '' });
			}
			return route.fulfill({ path: file });
		});

		await page.goto('http://arsa.test/onboarding', { waitUntil: 'networkidle' });

		async function shot(name) {
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
			await page.screenshot({
				path: `${evidence}/${width}-${name}.png`,
				fullPage: true
			});
		}

		// Pastikan kondisi awal kosong dan fokus keyboard terlihat.
		const namaUsaha = page.locator('#nama-usaha');
		assert.equal(await namaUsaha.inputValue(), '');
		assert.equal(await page.locator('[placeholder]').count(), 0, 'Tidak boleh ada placeholder pada form');

		await checkLayout(page, `${width}px tahap-1-awal`);

		let focused = false;
		for (let i = 0; i < 20; i++) {
			await page.keyboard.press('Tab');
			if (await namaUsaha.evaluate((el) => el.matches(':focus-visible'))) {
				focused = true;
				break;
			}
		}
		assert(focused, `Fokus keyboard tidak mencapai #nama-usaha dengan :focus-visible pada ${width}px`);
		await shot('awal-kosong');

		// Tahap 1: Periode > 1 minggu harus ditolak, lalu error hilang otomatis saat tanggal mulai diperbaiki
		await namaUsaha.fill(profile.businessName);
		await page.locator('#jenis-usaha').fill(profile.businessType);
		await page.locator('#label-periode').fill(profile.periodLabel);
		await page.locator('#periode-mulai').fill('2026-12-01');
		await page.locator('#periode-selesai').fill(profile.periodEnd);
		await page.getByRole('button', { name: 'Lanjut ke Kas & Batas Aman' }).click();
		await page.locator('.onboarding-error-summary').waitFor();
		assert(
			(await page.locator('.onboarding-error-summary').innerText()).includes('satu minggu'),
			'Periode lebih dari satu minggu harus ditolak'
		);
		await page.locator('#periode-mulai').fill(profile.periodStart);
		assert.equal(
			await page.locator('.onboarding-error-summary').count(),
			0,
			'Error periode lama harus hilang saat tanggal mulai diperbaiki menjadi satu minggu'
		);
		await page.getByRole('button', { name: 'Lanjut ke Kas & Batas Aman' }).click();

		// Tahap 2: Kas & Batas Aman
		await page.getByRole('heading', { name: 'Kas & Batas Aman', exact: true }).waitFor();
		await checkLayout(page, `${width}px tahap-2`);
		await page.locator('#onboarding-saldo-awal').fill(String(profile.openingCash));
		await page.locator('#onboarding-batas-aman').fill(String(profile.reserveLimit));
		await page.locator('#onboarding-biaya-tetap').fill(String(profile.fixedCost));
		await page.getByRole('button', { name: 'Lanjut ke Produk & Bahan' }).click();

		// Tahap 3: Produk & Bahan
		await page.getByRole('heading', { name: 'Produk & Bahan', exact: true }).waitFor();
		await page.locator('#tambah-produk-btn').click();
		await checkLayout(page, `${width}px tahap-3`);

		await page.getByLabel('Nama produk (wajib)').fill(product.name);
		await page.getByLabel('Satuan produk (wajib)').fill(product.unit);
		await page.getByLabel('Jumlah terjual (wajib)').fill(String(product.volume));
		await page.getByLabel('Harga jual per satuan (wajib)').fill(String(product.sellingPrice));

		await page.getByRole('button', { name: 'Tambah bahan' }).click();
		await page.getByLabel('Nama bahan (wajib)').fill(ingredient.name);
		await page.getByLabel('Satuan bahan (wajib)').fill(ingredient.unit);
		await page.getByLabel(`Jumlah per ${product.unit} (wajib)`).fill(String(ingredient.quantityPerUnit));
		await page.getByLabel(`Harga per ${ingredient.unit} (wajib)`).fill(String(ingredient.unitPrice));
		await checkLayout(page, `${width}px tahap-3-isi`);
		await page.getByRole('button', { name: 'Lanjut ke Pemasok' }).click();

		// Tahap 4: Pemasok + tautkan bahan ke pemasok
		await page.getByRole('heading', { name: 'Pemasok', exact: true }).waitFor();
		await page.locator('#tambah-pemasok-btn').click();
		await page.getByLabel('Nama pemasok (wajib)').fill(supplier.name);
		await page.getByLabel('Wilayah atau lokasi (opsional)').fill(supplier.location);
		await page.getByLabel('Catatan kontak atau jadwal (opsional)').fill(supplier.contactNote);
		await page.locator('input[type=checkbox]').first().check();
		await checkLayout(page, `${width}px tahap-4`);
		await page.getByRole('button', { name: 'Lanjut ke Tinjauan Draf' }).click();

		// Tahap 5: Tinjauan Draf awal
		await page.getByRole('heading', { name: 'Tinjauan Draf', exact: true }).waitFor();
		await checkLayout(page, `${width}px tahap-5-tinjauan`);
		assert(
			await page
				.locator('.table-scroll')
				.evaluateAll((els) => els.length >= 2 && els.every((el) => el.getAttribute('tabindex') === '0')),
			'Semua wadah gulir tabel harus dapat difokuskan dengan keyboard (tabIndex="0")'
		);
		const metricOverflow = await page.evaluate(() => {
			const card = document.querySelector('.onboarding-review .summary-card');
			const grid = document.querySelector('.onboarding-review .metrics-grid');
			if (!card || !grid) return ['summary-card atau metrics-grid tidak ditemukan'];
			const cardRect = card.getBoundingClientRect();
			const gridRect = grid.getBoundingClientRect();
			const issues = [];
			for (const dd of document.querySelectorAll('.onboarding-review .metrics-grid dd')) {
				const r = dd.getBoundingClientRect();
				if (r.right > gridRect.right + 1 || r.right > cardRect.right + 1 || r.left < gridRect.left - 1) {
					issues.push({
						text: dd.textContent?.trim(),
						ddRight: Math.round(r.right),
						gridRight: Math.round(gridRect.right),
						cardRight: Math.round(cardRect.right)
					});
				}
			}
			return issues;
		});
		assert.equal(
			metricOverflow.length,
			0,
			`Angka ringkasan keluar dari kartu pada ${width}px: ${JSON.stringify(metricOverflow)}`
		);
		const reviewText = await page.locator('.onboarding-review').innerText();
		assert(reviewText.includes('Rp1.000.000'), 'Saldo awal Rp1.000.000 tidak tampil di tinjauan');
		assert(reviewText.includes('Rp1.230.000'), 'Batas aman Rp1.230.000 tidak tampil di tinjauan');
		assert(reviewText.includes('Rp100.000'), 'Biaya tetap Rp100.000 tidak tampil di tinjauan');
		assert(reviewText.includes('Rp1.300.000'), 'Kas akhir Rp1.300.000 tidak tampil di tinjauan');
		assert(reviewText.includes('7–13 Des 2026'), 'Periode tidak tampil di tinjauan');
		assert(reviewText.includes(product.name), 'Produk tidak tampil di tinjauan');
		assert(reviewText.includes(ingredient.name), 'Bahan tidak tampil di tinjauan');
		assert(reviewText.includes(supplier.name), 'Pemasok tidak tampil di tinjauan');
		await shot('tinjauan-awal');

		// Skenario negatif: Kembali satu tahap (dari Tinjauan ke Pemasok) — data tidak boleh hilang
		await page.locator('.onboarding-actions').getByRole('button', { name: 'Kembali' }).click();
		await page.getByRole('heading', { name: 'Pemasok', exact: true }).waitFor();
		assert.equal(await page.getByLabel('Nama pemasok (wajib)').inputValue(), supplier.name);
		assert(await page.locator('input[type=checkbox]').first().isChecked());

		// Kembali ke Produk & Bahan — data tidak boleh hilang
		await page.locator('.onboarding-actions').getByRole('button', { name: 'Kembali' }).click();
		await page.getByRole('heading', { name: 'Produk & Bahan', exact: true }).waitFor();
		assert.equal(await page.getByLabel('Nama produk (wajib)').inputValue(), product.name);
		assert.equal(await page.getByLabel('Jumlah terjual (wajib)').inputValue(), String(product.volume));

		// Hapus harga bahan + masukkan volume negatif
		const ingPriceInput = page.getByLabel(`Harga per ${ingredient.unit} (wajib)`);
		const volumeInput = page.getByLabel('Jumlah terjual (wajib)');
		await ingPriceInput.fill('');
		await volumeInput.fill('-1');
		await page.getByRole('button', { name: 'Lanjut ke Pemasok' }).click();
		await page.locator('.onboarding-error-summary').waitFor();
		const errSummary = await page.locator('.onboarding-error-summary').innerText();
		assert(errSummary.includes('tidak boleh negatif'), 'Pesan penolakan volume negatif tidak tampil');
		assert(errSummary.includes('belum diisi'), 'Pesan harga bahan kosong tidak tampil');
		assert.equal(await ingPriceInput.inputValue(), '', 'Harga bahan kosong berubah diam-diam');
		await checkLayout(page, `${width}px tahap-3-error`);
		await shot('volume-negatif-harga-kosong');

		// Lompat ke Tinjauan Draf lewat stepper -> pastikan belum lengkap dan konfirmasi nonaktif
		await page.locator('.stepper-btn', { hasText: 'Tinjauan' }).click();
		await page.getByRole('heading', { name: 'Tinjauan Draf', exact: true }).waitFor();
		const incompleteText = await page.locator('.onboarding-review').innerText();
		assert(incompleteText.includes('Belum lengkap'), 'Status belum lengkap harus tampil saat data kurang');
		assert(!incompleteText.includes('Rp1.300.000'), 'Kas akhir lama masih tampil saat data tidak valid');
		assert(
			await page.getByRole('button', { name: 'Konfirmasi draf' }).isDisabled(),
			'Tombol konfirmasi harus nonaktif saat draf tidak valid'
		);
		await shot('tinjauan-belum-lengkap');

		// Cek biaya tetap kosong tetap kosong (bukan Rp0) dan tombol "Perbaiki di ..." mengembalikan fokus ke field terkait
		await page.locator('.stepper-btn', { hasText: 'Kas' }).click();
		await page.getByRole('heading', { name: 'Kas & Batas Aman', exact: true }).waitFor();
		await page.locator('#onboarding-biaya-tetap').fill('');
		assert.equal(await page.locator('#onboarding-biaya-tetap').inputValue(), '');
		await page.locator('.stepper-btn', { hasText: 'Tinjauan' }).click();
		const fixedEmptyText = await page.locator('.onboarding-review').innerText();
		assert(fixedEmptyText.includes('Belum diisi'), 'Biaya tetap kosong harus ditampilkan sebagai Belum diisi');
		await page.getByRole('button', { name: 'Perbaiki di Kas & Batas Aman' }).click();
		await page.getByRole('heading', { name: 'Kas & Batas Aman', exact: true }).waitFor();
		await page.waitForFunction(() => document.activeElement?.id === 'onboarding-biaya-tetap');
		assert.equal(
			await page.evaluate(() => document.activeElement?.id),
			'onboarding-biaya-tetap',
			'Tombol Perbaiki harus memindahkan fokus ke kolom biaya tetap'
		);
		await page.locator('#onboarding-biaya-tetap').fill(String(profile.fixedCost));

		// Pemulihan: perbaiki harga bahan dan volume lalu konfirmasi draf
		await page.locator('.stepper-btn', { hasText: 'Produk' }).click();
		await page.getByRole('heading', { name: 'Produk & Bahan', exact: true }).waitFor();
		await page.getByLabel(`Harga per ${ingredient.unit} (wajib)`).fill(String(ingredient.unitPrice));
		await page.getByLabel('Jumlah terjual (wajib)').fill(String(product.volume));
		await page.getByRole('button', { name: 'Lanjut ke Pemasok' }).click();
		await page.getByRole('button', { name: 'Lanjut ke Tinjauan Draf' }).click();

		await page.getByRole('heading', { name: 'Tinjauan Draf', exact: true }).waitFor();
		const recoveredText = await page.locator('.onboarding-review').innerText();
		assert(recoveredText.includes('Rp1.300.000'), 'Kas akhir Rp1.300.000 tidak pulih');
		const confirmBtn = page.getByRole('button', { name: 'Konfirmasi draf' });
		assert(await confirmBtn.isEnabled(), 'Tombol konfirmasi harus aktif setelah draf diperbaiki');
		await confirmBtn.click();
		await page.locator('.onboarding-confirmed').waitFor();
		await checkLayout(page, `${width}px tahap-5-pulih`);
		await shot('pulih-konfirmasi');

		// Tambah layanan tanpa bahan -> pastikan bisa dikonfirmasi & hapus item memulihkan fokus
		await page.locator('.stepper-btn', { hasText: 'Produk' }).click();
		await page.getByRole('heading', { name: 'Produk & Bahan', exact: true }).waitFor();
		await page.locator('#tambah-produk-btn').click();
		const serviceCard = page.locator('fieldset.onboarding-card').nth(1);
		await serviceCard.locator('select').first().selectOption('layanan');
		await serviceCard.getByLabel('Nama layanan (wajib)').fill('Jasa Antar');
		await serviceCard.getByLabel('Satuan layanan (wajib)').fill('kali');
		await serviceCard.getByLabel('Jumlah terjual (wajib)').fill('10');
		await serviceCard.getByLabel('Harga jual per satuan (wajib)').fill('5000');
		await checkLayout(page, `${width}px tahap-3-layanan`);
		await page.locator('.stepper-btn', { hasText: 'Tinjauan' }).click();
		const withServiceText = await page.locator('.onboarding-review').innerText();
		assert(withServiceText.includes('Jasa Antar'), 'Layanan tanpa bahan harus tampil di tinjauan');
		assert(withServiceText.includes('Rp1.350.000'), 'Kas akhir dengan layanan Rp50.000 harus Rp1.350.000');
		assert(
			await page.getByRole('button', { name: 'Konfirmasi draf' }).isEnabled(),
			'Layanan tanpa bahan harus tetap dapat dikonfirmasi'
		);

		// Hapus layanan -> fokus kembali ke tombol tambah produk, bukan body
		await page.locator('.stepper-btn', { hasText: 'Produk' }).click();
		await page.locator('fieldset.onboarding-card').nth(1).getByRole('button', { name: 'Hapus layanan' }).click();
		await page.waitForFunction(() => document.activeElement?.id === 'tambah-produk-btn');
		assert.equal(
			await page.evaluate(() => document.activeElement?.id),
			'tambah-produk-btn',
			'Fokus harus kembali ke tombol tambah produk setelah menghapus item'
		);

		// Uji hapus pemasok melepaskan tautan bahan dan tidak menyisakan nilai select usang
		await page.locator('.stepper-btn', { hasText: 'Pemasok' }).click();
		await page.getByRole('button', { name: 'Hapus pemasok' }).click();
		await page.waitForFunction(() => document.activeElement?.id === 'tambah-pemasok-btn');
		assert.equal(
			await page.evaluate(() => document.activeElement?.id),
			'tambah-pemasok-btn',
			'Fokus harus kembali ke tombol tambah pemasok setelah menghapus pemasok'
		);
		await page.locator('.stepper-btn', { hasText: 'Produk' }).click();
		assert.equal(
			await page.locator('fieldset.onboarding-card').first().locator('.onboarding-ingredient-card select').inputValue(),
			'',
			'Pilihan pemasok pada bahan harus kembali kosong setelah pemasok dihapus'
		);

		// Uji overflow akumulasi totalRevenue lintas dua produk valid -> konfirmasi wajib nonaktif
		await page.getByLabel('Jumlah terjual (wajib)').fill('1');
		await page.getByLabel('Harga jual per satuan (wajib)').fill('6000000000000000');
		await page.locator('#tambah-produk-btn').click();
		const overflowCard = page.locator('fieldset.onboarding-card').nth(1);
		await overflowCard.locator('select').first().selectOption('layanan');
		await overflowCard.getByLabel('Nama layanan (wajib)').fill('Layanan Besar');
		await overflowCard.getByLabel('Satuan layanan (wajib)').fill('sesi');
		await overflowCard.getByLabel('Jumlah terjual (wajib)').fill('1');
		await overflowCard.getByLabel('Harga jual per satuan (wajib)').fill('6000000000000000');
		await page.locator('.stepper-btn', { hasText: 'Tinjauan' }).click();
		const overflowReview = await page.locator('.onboarding-review').innerText();
		assert(
			overflowReview.includes('batas hitung aman'),
			'Overflow total penerimaan harus menampilkan pesan batas hitung aman'
		);
		assert(
			await page.getByRole('button', { name: 'Konfirmasi draf' }).isDisabled(),
			'Tombol konfirmasi harus nonaktif saat total penerimaan melampaui batas integer aman'
		);

		await context.close();
		console.log(`Onboarding A-01 lulus pada lebar ${width} px`);
	}
} finally {
	await browser.close();
}
