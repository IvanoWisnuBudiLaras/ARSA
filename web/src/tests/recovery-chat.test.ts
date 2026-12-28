import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { RecoveryAssistantPayload } from '$lib/contracts/recovery-chat';
import {
	isStaleRequest,
	sanitizeAssistantPayload,
	validateChatMessage
} from '$lib/utils/recovery-chat';

const fixturePath = path.resolve(process.cwd(), '../tests/fixtures/d-01/warung-chat.json');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as {
	businesses: Array<{ id: string; name: string }>;
	exchanges: Record<string, { default: RecoveryAssistantPayload }>;
};

describe('Validasi pesan interaksi AI (D-01)', () => {
	it('menolak pesan kosong atau hanya spasi', () => {
		expect(validateChatMessage('').valid).toBe(false);
		expect(validateChatMessage('   \n\t  ').valid).toBe(false);
	});

	it('menerima pertanyaan valid dan memangkas spasi tepi', () => {
		const res = validateChatMessage('  Bagaimana menutup kekurangan Rp30.000?  ');
		expect(res.valid).toBe(true);
		expect(res.trimmed).toBe('Bagaimana menutup kekurangan Rp30.000?');
	});

	it('menolak pesan melebihi 1000 karakter', () => {
		const res = validateChatMessage('a'.repeat(1001));
		expect(res.valid).toBe(false);
	});
});

describe('Sanitasi respons asisten dan isolasi lintas usaha (D-01)', () => {
	it('menerima respons Warung Nasi dengan fakta, asumsi, prediksi, rekomendasi, dan sumber', () => {
		const raw = fixture.exchanges['warung-nasi-sintetis'].default;
		const clean = sanitizeAssistantPayload(raw, 'warung-nasi-sintetis');
		expect(clean).not.toBeNull();
		expect(clean?.sections.map((s) => s.kind)).toEqual([
			'fakta',
			'asumsi',
			'prediksi',
			'rekomendasi'
		]);
		expect(clean?.sources.length).toBeGreaterThan(0);
		expect(clean?.comparison.find((c) => c.id === 'naik-500-tetap')?.projectedCash).toBe(1250000);
	});

	it('menolak payload milik usaha lain (isolasi Warung Nasi vs Kedai Kopi)', () => {
		const rawKopi = fixture.exchanges['kedai-kopi-sintetis'].default;
		const clean = sanitizeAssistantPayload(rawKopi, 'warung-nasi-sintetis');
		expect(clean).toBeNull();
	});

	it('menolak tautan eksternal/javascript pada sumber dan aksi lanjut', () => {
		const raw = structuredClone(fixture.exchanges['warung-nasi-sintetis'].default);
		raw.sources.push({ id: 'xss', label: 'Bahaya', href: 'javascript:alert(1)' });
		raw.sources.push({ id: 'ext', label: 'Luar', href: 'https://evil.example' });
		raw.nextAction = { label: 'Luar', href: '//evil.example' };
		const clean = sanitizeAssistantPayload(raw, 'warung-nasi-sintetis');
		expect(clean?.sources.map((s) => s.id)).toEqual(['src-warung-naik', 'src-warung-simulasi']);
		expect(clean?.nextAction).toBeUndefined();
	});

	it('mendeteksi respons terlambat (out-of-order) via sequence number', () => {
		expect(isStaleRequest(1, 2)).toBe(true);
		expect(isStaleRequest(2, 2)).toBe(false);
	});
});
