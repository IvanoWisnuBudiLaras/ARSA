import type {
	ExecutionProgressEvent,
	ExecutionProgressState,
	ExecutionStatus
} from '$lib/contracts/execution-progress';

const TERMINAL_STATUSES = new Set<ExecutionStatus>(['completed', 'failed', 'cancelled']);

export const PROGRESS_STATUS_LABELS: Record<ExecutionStatus, string> = {
	waiting: 'Menunggu',
	running: 'Sedang berjalan',
	needs_input: 'Membutuhkan masukan',
	awaiting_approval: 'Menunggu persetujuan',
	completed: 'Selesai',
	failed: 'Gagal',
	cancelled: 'Dibatalkan'
};

/**
 * Menerapkan pembaruan progres secara monotonik:
 * - Mengabaikan pesan lama (sequence lebih kecil atau sama) dan mundur dari status terminal.
 * - Tidak pernah menandai selesai jika persistedConfirmation bernilai false.
 */
export function applyProgressEvent(
	current: ExecutionProgressState | null,
	incoming: ExecutionProgressEvent
): ExecutionProgressState {
	if (current) {
		if (current.runId === incoming.runId && incoming.sequence <= current.sequence) {
			return current;
		}
		if (
			current.runId === incoming.runId &&
			TERMINAL_STATUSES.has(current.status) &&
			current.persistedConfirmation
		) {
			return current;
		}
	}

	const isUnconfirmedComplete =
		incoming.status === 'completed' && !incoming.persistedConfirmation;

	const effectiveStatus: ExecutionStatus = isUnconfirmedComplete
		? 'awaiting_approval'
		: incoming.status;

	const cleanActivities = incoming.activities
		.map((item) => item.trim())
		.filter((item) => item.length > 0);

	return {
		runId: incoming.runId,
		businessId: incoming.businessId,
		sequence: incoming.sequence,
		status: effectiveStatus,
		headline: isUnconfirmedComplete
			? 'Menunggu kepastian penyimpanan hasil'
			: incoming.headline,
		activities: cleanActivities,
		persistedConfirmation: incoming.persistedConfirmation,
		uncertainResult: isUnconfirmedComplete,
		errorSummary: incoming.errorSummary,
		updatedAt: incoming.updatedAt
	};
}
