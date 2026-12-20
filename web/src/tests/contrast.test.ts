import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function parseTokens(css: string): Record<string, string> {
	const tokens: Record<string, string> = {};
	for (const match of css.matchAll(/(--arsa-[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
		tokens[match[1]] = match[2].toLowerCase();
	}
	return tokens;
}

function relativeLuminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16) / 255;
	const g = parseInt(hex.slice(3, 5), 16) / 255;
	const b = parseInt(hex.slice(5, 7), 16) / 255;

	const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
	return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fg: string, bg: string): number {
	const l1 = relativeLuminance(fg);
	const l2 = relativeLuminance(bg);
	const lighter = Math.max(l1, l2);
	const darker = Math.min(l1, l2);
	return (lighter + 0.05) / (darker + 0.05);
}

describe('Kontras warna DSD (WCAG 2.1 AA >= 4,5:1)', () => {
	const tokenPath = path.resolve(process.cwd(), 'src/lib/styles/tokens.css');
	const tokens = parseTokens(readFileSync(tokenPath, 'utf8'));

	const pairs: Array<[string, string, string]> = [
		['Teks utama di latar putih', '--arsa-text', '--arsa-bg'],
		['Teks sekunder di latar putih', '--arsa-text-muted', '--arsa-bg'],
		['Teks utama di permukaan abu', '--arsa-text', '--arsa-surface'],
		['Teks tombol utama', '--arsa-action-text', '--arsa-action'],
		['Tautan aksi di latar putih', '--arsa-action', '--arsa-bg'],
		['Navigasi aktif di latar biru lembut', '--arsa-action', '--arsa-action-soft'],
		['Status stabil', '--arsa-stable', '--arsa-stable-bg'],
		['Status waspada', '--arsa-warning', '--arsa-warning-bg'],
		['Status kritis', '--arsa-critical', '--arsa-critical-bg'],
		['Status belum lengkap', '--arsa-incomplete', '--arsa-incomplete-bg']
	];

	for (const [label, fgKey, bgKey] of pairs) {
		it(`${label} (${fgKey} di atas ${bgKey})`, () => {
			const fg = tokens[fgKey];
			const bg = tokens[bgKey];
			expect(fg, `Token ${fgKey} tidak ditemukan`).toBeDefined();
			expect(bg, `Token ${bgKey} tidak ditemukan`).toBeDefined();
			const ratio = contrastRatio(fg, bg);
			expect(ratio).toBeGreaterThanOrEqual(4.5);
		});
	}
});
