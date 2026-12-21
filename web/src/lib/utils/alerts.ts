import type {
	DeduplicatedEarlyWarning,
	EarlyWarningItem,
	EarlyWarningStatus
} from '@/lib/contracts/alerts';
import type { StatusKind } from '@/lib/contracts/decision';

const SAFE_RISK_HREF = /^\/risiko(?:\/[a-zA-Z0-9_-]+)?(?:\?[a-zA-Z0-9_=&-]+)?(?:#[a-zA-Z0-9_-]+)?$/;

const STATUS_SORT_ORDER: Record<EarlyWarningStatus, number> = {
	aktif: 0,
	'tidak-tersedia': 1,
	selesai: 2
};

/**
 * Validasi tautan internal ke halaman risiko agar URL asing atau berbahaya
 * tidak pernah dirender sebagai tautan aktif.
 */
export function sanitizeRiskHref(href: string | undefined): string | null {
	if (!href) return null;
	const trimmed = href.trim();
	if (!SAFE_RISK_HREF.test(trimmed)) return null;
	if (trimmed.includes('..') || trimmed.startsWith('//')) return null;
	return trimmed;
}

/**
 * Membuat kunci deduplikasi yang stabil untuk mencegah peringatan yang sama
 * muncul lebih dari sekali.
 */
export function buildAlertDedupeKey(alert: EarlyWarningItem): string {
	const explicit = alert.dedupeKey?.trim();
	if (explicit) return explicit;
	const amount = alert.shortfallAmount ?? 'none';
	return `${alert.businessId}:${alert.riskId}:${alert.periodLabel}:${amount}`;
}

function parseTimestamp(value: string): number {
	const ms = Date.parse(value);
	return Number.isFinite(ms) ? ms : 0;
}

/**
 * Menggabungkan pemberitahuan berulang menjadi satu entri kanonis.
 * Peringatan aktif belum dibaca diurutkan paling atas.
 */
export function deduplicateAlerts(alerts: EarlyWarningItem[]): DeduplicatedEarlyWarning[] {
	const map = new Map<string, DeduplicatedEarlyWarning>();

	for (const alert of alerts) {
		const key = buildAlertDedupeKey(alert);
		const existing = map.get(key);
		if (!existing) {
			map.set(key, { key, alert, occurrences: 1 });
			continue;
		}

		const incomingTime = parseTimestamp(alert.updatedAt);
		const existingTime = parseTimestamp(existing.alert.updatedAt);
		const winner = incomingTime >= existingTime ? alert : existing.alert;
		const mergedRead = existing.alert.read || alert.read;

		map.set(key, {
			key,
			alert: { ...winner, read: mergedRead },
			occurrences: existing.occurrences + 1
		});
	}

	return Array.from(map.values()).sort((a, b) => {
		const statusDiff = STATUS_SORT_ORDER[a.alert.status] - STATUS_SORT_ORDER[b.alert.status];
		if (statusDiff !== 0) return statusDiff;

		if (a.alert.read !== b.alert.read) {
			return a.alert.read ? 1 : -1;
		}

		return parseTimestamp(b.alert.updatedAt) - parseTimestamp(a.alert.updatedAt);
	});
}

export function countUnreadActiveAlerts(items: DeduplicatedEarlyWarning[]): number {
	return items.filter((item) => item.alert.status === 'aktif' && !item.alert.read).length;
}

export function mapAlertBadge(alert: EarlyWarningItem): { status: StatusKind; label: string } {
	if (alert.status === 'selesai') {
		return { status: 'stabil', label: 'Selesai' };
	}
	if (alert.status === 'tidak-tersedia' || !alert.riskAvailable) {
		return { status: 'belum-lengkap', label: 'Risiko tidak tersedia' };
	}
	if (
		alert.shortfallAmount !== undefined &&
		alert.shortfallAmount !== null &&
		Number.isFinite(alert.shortfallAmount) &&
		alert.shortfallAmount < 0
	) {
		return { status: 'kritis', label: 'Perlu tindakan' };
	}
	return { status: 'waspada', label: 'Perlu ditinjau' };
}
