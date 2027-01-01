export type MemoryStatus = 'aktif' | 'kedaluwarsa';

export type MemorySource = 'input_pemilik' | 'riwayat_keputusan' | 'evaluasi_terkonfirmasi';

export interface BusinessMemoryItem {
	id: string;
	label: string;
	value: string;
	source: MemorySource;
	sourceLabel: string;
	status: MemoryStatus;
	recordedAt: string;
	expiresAt: string;
	allowedForPersonalization: boolean;
	consequenceOnDelete: string;
}

export interface BusinessMemorySnapshot {
	businessId: string;
	businessName: string;
	personalizationEnabled: boolean;
	items: BusinessMemoryItem[];
}

export interface BusinessMemoryAdapter {
	loadSnapshot(signal?: AbortSignal): Promise<BusinessMemorySnapshot>;
	updateItemValue(id: string, value: string): Promise<BusinessMemoryItem>;
	updateItemPermission(id: string, allowed: boolean): Promise<BusinessMemoryItem>;
	deleteItem(id: string): Promise<void>;
	setPersonalizationEnabled(enabled: boolean): Promise<boolean>;
}
