import type {
	BusinessMemoryItem,
	BusinessMemorySnapshot,
	MemorySource,
	MemoryStatus
} from '$lib/contracts/business-memory';

const VALID_SOURCES: MemorySource[] = [
	'input_pemilik',
	'riwayat_keputusan',
	'evaluasi_terkonfirmasi'
];
const VALID_STATUSES: MemoryStatus[] = ['aktif', 'kedaluwarsa'];

export function isValidMemoryItem(input: unknown): input is BusinessMemoryItem {
	if (!input || typeof input !== 'object') return false;
	const item = input as Record<string, unknown>;
	return (
		typeof item.id === 'string' &&
		item.id.trim().length > 0 &&
		typeof item.label === 'string' &&
		item.label.trim().length > 0 &&
		typeof item.value === 'string' &&
		item.value.trim().length > 0 &&
		typeof item.source === 'string' &&
		VALID_SOURCES.includes(item.source as MemorySource) &&
		typeof item.sourceLabel === 'string' &&
		item.sourceLabel.trim().length > 0 &&
		typeof item.status === 'string' &&
		VALID_STATUSES.includes(item.status as MemoryStatus) &&
		typeof item.recordedAt === 'string' &&
		item.recordedAt.trim().length > 0 &&
		typeof item.expiresAt === 'string' &&
		item.expiresAt.trim().length > 0 &&
		typeof item.allowedForPersonalization === 'boolean' &&
		typeof item.consequenceOnDelete === 'string' &&
		item.consequenceOnDelete.trim().length > 0
	);
}

export function isValidMemorySnapshot(input: unknown): input is BusinessMemorySnapshot {
	if (!input || typeof input !== 'object') return false;
	const data = input as Record<string, unknown>;
	return (
		typeof data.businessId === 'string' &&
		data.businessId.trim().length > 0 &&
		typeof data.businessName === 'string' &&
		data.businessName.trim().length > 0 &&
		typeof data.personalizationEnabled === 'boolean' &&
		Array.isArray(data.items) &&
		data.items.every(isValidMemoryItem)
	);
}

export function partitionMemories(items: BusinessMemoryItem[]): {
	active: BusinessMemoryItem[];
	expired: BusinessMemoryItem[];
} {
	const active: BusinessMemoryItem[] = [];
	const expired: BusinessMemoryItem[] = [];
	for (const item of items) {
		if (item.status === 'aktif') {
			active.push(item);
		} else {
			expired.push(item);
		}
	}
	return { active, expired };
}

export function validateMemoryValue(value: string): { valid: boolean; error: string } {
	const trimmed = value.trim();
	if (!trimmed) {
		return { valid: false, error: 'Nilai tidak boleh kosong.' };
	}
	if (trimmed.length > 200) {
		return { valid: false, error: 'Nilai terlalu panjang (maksimal 200 karakter).' };
	}
	return { valid: true, error: '' };
}
