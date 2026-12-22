import type {
	RecoveryAssistantPayload,
	RecoveryComparisonRow,
	RecoverySection,
	RecoverySectionKind,
	RecoverySourceRef
} from '$lib/contracts/recovery-chat';

const ALLOWED_KINDS = new Set<RecoverySectionKind>([
	'fakta',
	'asumsi',
	'prediksi',
	'rekomendasi'
]);

export const SECTION_LABELS: Record<RecoverySectionKind, string> = {
	fakta: 'Fakta usaha',
	asumsi: 'Asumsi dipakai',
	prediksi: 'Perkiraan dampak',
	rekomendasi: 'Saran tindakan'
};

export interface MessageValidationResult {
	valid: boolean;
	trimmed: string;
	error?: string;
}

export function validateChatMessage(raw: string): MessageValidationResult {
	const trimmed = raw.trim();
	if (trimmed.length === 0) {
		return {
			valid: false,
			trimmed: '',
			error: 'Tulis pertanyaan terlebih dahulu sebelum mengirim.'
		};
	}
	if (trimmed.length > 1000) {
		return {
			valid: false,
			trimmed,
			error: 'Pertanyaan maksimal 1.000 karakter agar mudah diproses.'
		};
	}
	return { valid: true, trimmed };
}

function isSafeInternalHref(href: unknown): href is string {
	return typeof href === 'string' && href.startsWith('/') && !href.startsWith('//');
}

function sanitizeSections(raw: unknown): RecoverySection[] {
	if (!Array.isArray(raw)) return [];
	const out: RecoverySection[] = [];
	for (const item of raw) {
		if (!item || typeof item !== 'object') continue;
		const rec = item as Record<string, unknown>;
		if (typeof rec.kind !== 'string' || !ALLOWED_KINDS.has(rec.kind as RecoverySectionKind)) {
			continue;
		}
		const items = Array.isArray(rec.items)
			? rec.items
					.filter((line): line is string => typeof line === 'string' && line.trim().length > 0)
					.map((line) => line.trim())
			: [];
		if (items.length === 0) continue;
		out.push({
			kind: rec.kind as RecoverySectionKind,
			title:
				typeof rec.title === 'string' && rec.title.trim().length > 0
					? rec.title.trim()
					: SECTION_LABELS[rec.kind as RecoverySectionKind],
			items
		});
	}
	return out;
}

function sanitizeComparison(raw: unknown): RecoveryComparisonRow[] {
	if (!Array.isArray(raw)) return [];
	const out: RecoveryComparisonRow[] = [];
	for (const item of raw) {
		if (!item || typeof item !== 'object') continue;
		const rec = item as Record<string, unknown>;
		if (
			typeof rec.id !== 'string' ||
			typeof rec.label !== 'string' ||
			typeof rec.projectedCash !== 'number' ||
			!Number.isSafeInteger(rec.projectedCash) ||
			typeof rec.reserveDelta !== 'number' ||
			!Number.isSafeInteger(rec.reserveDelta)
		) {
			continue;
		}
		const benefitDelta =
			typeof rec.benefitDelta === 'number' && Number.isSafeInteger(rec.benefitDelta)
				? rec.benefitDelta
				: undefined;
		out.push({
			id: rec.id,
			label: rec.label.trim(),
			projectedCash: rec.projectedCash,
			reserveDelta: rec.reserveDelta,
			benefitDelta
		});
	}
	return out;
}

function sanitizeSources(raw: unknown): RecoverySourceRef[] {
	if (!Array.isArray(raw)) return [];
	const out: RecoverySourceRef[] = [];
	for (const item of raw) {
		if (!item || typeof item !== 'object') continue;
		const rec = item as Record<string, unknown>;
		if (
			typeof rec.id === 'string' &&
			typeof rec.label === 'string' &&
			rec.label.trim().length > 0 &&
			isSafeInternalHref(rec.href)
		) {
			out.push({
				id: rec.id,
				label: rec.label.trim(),
				href: rec.href
			});
		}
	}
	return out;
}

/**
 * Memastikan jawaban asisten sesuai kontrak usaha aktif, memiliki rujukan,
 * dan memisahkan fakta/asumsi/perkiraan/saran. Menolak data lintas usaha.
 */
export function sanitizeAssistantPayload(
	raw: unknown,
	expectedBusinessId: string
): RecoveryAssistantPayload | null {
	if (!raw || typeof raw !== 'object') return null;
	const rec = raw as Record<string, unknown>;

	if (typeof rec.businessId !== 'string' || rec.businessId !== expectedBusinessId) {
		return null;
	}
	if (typeof rec.headline !== 'string' || rec.headline.trim().length === 0) {
		return null;
	}

	const sections = sanitizeSections(rec.sections);
	if (sections.length === 0) {
		return null;
	}

	const comparison = sanitizeComparison(rec.comparison);
	const sources = sanitizeSources(rec.sources);

	let nextAction: RecoveryAssistantPayload['nextAction'];
	if (rec.nextAction && typeof rec.nextAction === 'object') {
		const action = rec.nextAction as Record<string, unknown>;
		if (
			typeof action.label === 'string' &&
			action.label.trim().length > 0 &&
			isSafeInternalHref(action.href)
		) {
			nextAction = {
				label: action.label.trim(),
				href: action.href
			};
		}
	}

	return {
		requestId: typeof rec.requestId === 'string' ? rec.requestId : 'resp',
		businessId: rec.businessId,
		headline: rec.headline.trim(),
		sections,
		comparison,
		sources,
		nextAction
	};
}

export function isStaleRequest(requestSeq: number, activeSeq: number): boolean {
	return requestSeq !== activeSeq;
}
