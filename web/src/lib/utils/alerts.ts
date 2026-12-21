import type {
	DeduplicatedEarlyWarning,
	EarlyWarningItem,
	EarlyWarningStatus
} from '@/lib/contracts/alerts';
import type { StatusKind } from '@/lib/contracts/decision';

const SAFE_RISK_HREF =
	/^\/risiko(?:\/[a-zA-Z0-9_-]+)?(?:\?[a-zA-Z0-9_-]+(?:=[a-zA-Z0-9_-]+)?(?:&[a-zA-Z0-9_-]+(?:=[a-zA-Z0-9_-]+)?)*)?(?:#[a-zA-Z0-9_-]+)?$/;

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
	if (typeof href !== 'string') return null;
	const trimmed = href.trim();
	if (!SAFE_RISK_HREF.test(trimmed)) return null;
	if (trimmed.includes('..') || trimmed.startsWith('//')) return null;
	return trimmed;
}

/**
 * Membaca parameter query `risiko` secara aman untuk pemilihan detail risiko.
 * Mengembalikan `undefined` bila kosong sehingga tampilan tetap di daftar peringatan.
 */
export function parseRiskIdParam(raw: string | null | undefined): string | undefined {
	if (typeof raw !== 'string') return undefined;
	const trimmed = raw.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Membuat kunci deduplikasi yang stabil dan terpisah per usaha untuk mencegah
 * peringatan yang sama muncul lebih dari sekali atau bertabrakan lintas usaha.
 */
export function buildAlertDedupeKey(alert: EarlyWarningItem): string {
	const businessId = alert.businessId.trim();
	const explicit = alert.dedupeKey?.trim();
	if (explicit) {
		return businessId && !explicit.startsWith(`${businessId}:`)
			? `${businessId}:${explicit}`
			: explicit;
	}
	const amount =
		alert.shortfallAmount !== undefined &&
		alert.shortfallAmount !== null &&
		Number.isFinite(alert.shortfallAmount)
			? alert.shortfallAmount === 0
				? 0
				: alert.shortfallAmount
			: 'none';
	return `${businessId}:${alert.riskId.trim()}:${alert.periodLabel.trim()}:${amount}`;
}

/**
 * Menerapkan status baca tingkat grup ke seluruh entri duplikat agar tindakan
 * "Tandai belum dibaca" maupun "Tandai sudah dibaca" selalu konsisten.
 */
export function applyAlertReadOverrides(
	alerts: EarlyWarningItem[],
	groupReadOverrides: Record<string, boolean>
): EarlyWarningItem[] {
	return alerts.map((alert) => {
		const key = buildAlertDedupeKey(alert);
		if (Object.prototype.hasOwnProperty.call(groupReadOverrides, key)) {
			return { ...alert, read: groupReadOverrides[key] };
		}
		return alert;
	});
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
			map.set(key, { key, alert, occurrences: 1, memberIds: [alert.id] });
			continue;
		}

		const incomingTime = parseTimestamp(alert.updatedAt);
		const existingTime = parseTimestamp(existing.alert.updatedAt);
		const winner = incomingTime >= existingTime ? alert : existing.alert;
		const mergedRead = existing.alert.read || alert.read;
		const memberIds = existing.memberIds.includes(alert.id)
			? existing.memberIds
			: [...existing.memberIds, alert.id];

		map.set(key, {
			key,
			alert: { ...winner, read: mergedRead },
			occurrences: existing.occurrences + 1,
			memberIds
		});
	}

	return Array.from(map.values()).sort((a, b) => {
		const statusDiff = STATUS_SORT_ORDER[a.alert.status] - STATUS_SORT_ORDER[b.alert.status];
		if (statusDiff !== 0) return statusDiff;

		if (a.alert.read !== b.alert.read) {
			return a.alert.read ? 1 : -1;
		}

		const timeDiff = parseTimestamp(b.alert.updatedAt) - parseTimestamp(a.alert.updatedAt);
		if (timeDiff !== 0) return timeDiff;

		return a.alert.id.localeCompare(b.alert.id);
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
