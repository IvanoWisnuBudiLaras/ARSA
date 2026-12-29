import type { StatusKind } from '$lib/contracts/decision';
import type {
	ActiveRiskSummary,
	BaselineCondition,
	LoadWorkspaceInput,
	NoActionCondition,
	ProfileVersionSummary,
	SimulationWorkspaceData,
	WorkspaceResponse
} from '$lib/contracts/simulation-workspace';

const STATUS_KINDS = new Set<StatusKind>(['stabil', 'waspada', 'kritis', 'belum-lengkap']);

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function isSafeInteger(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value);
}

function isNonNegativeInteger(value: unknown): value is number {
	return isSafeInteger(value) && value >= 0;
}

function isPositiveInteger(value: unknown): value is number {
	return isSafeInteger(value) && value > 0;
}

function isIsoDate(value: unknown): value is string {
	return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function sanitizeVersions(raw: unknown): ProfileVersionSummary[] | null {
	if (!Array.isArray(raw) || raw.length === 0) return null;
	const versions: ProfileVersionSummary[] = [];
	const seen = new Set<number>();
	let latestCount = 0;
	for (const item of raw) {
		if (!isRecord(item) || !isPositiveInteger(item.version) || typeof item.isLatest !== 'boolean') {
			return null;
		}
		if (seen.has(item.version)) return null;
		seen.add(item.version);
		if (item.isLatest) {
			latestCount += 1;
			if (latestCount > 1) return null;
		}
		versions.push({ version: item.version, isLatest: item.isLatest });
	}
	return versions;
}

function sanitizeRisk(raw: unknown): ActiveRiskSummary | null {
	if (!isRecord(raw)) return null;
	if (
		!isNonEmptyString(raw.id) ||
		!isNonEmptyString(raw.title) ||
		!isNonEmptyString(raw.ingredientName) ||
		!isNonNegativeInteger(raw.previousUnitCost) ||
		!isNonNegativeInteger(raw.newUnitCost) ||
		!isNonEmptyString(raw.unitLabel) ||
		!isNonEmptyString(raw.sourceLabel) ||
		!isNonEmptyString(raw.confidenceLabel) ||
		typeof raw.urgency !== 'string' ||
		!STATUS_KINDS.has(raw.urgency as StatusKind) ||
		!isNonEmptyString(raw.urgencyLabel)
	) {
		return null;
	}
	return {
		id: raw.id,
		title: raw.title.trim(),
		ingredientName: raw.ingredientName.trim(),
		previousUnitCost: raw.previousUnitCost,
		newUnitCost: raw.newUnitCost,
		unitLabel: raw.unitLabel.trim(),
		sourceLabel: raw.sourceLabel.trim(),
		confidenceLabel: raw.confidenceLabel.trim(),
		urgency: raw.urgency as StatusKind,
		urgencyLabel: raw.urgencyLabel.trim()
	};
}

function sanitizeBaseline(raw: unknown): BaselineCondition | null {
	if (!isRecord(raw)) return null;
	if (
		!isNonEmptyString(raw.label) ||
		!isSafeInteger(raw.closingCash) ||
		!isSafeInteger(raw.reserveGap) ||
		!isSafeInteger(raw.openingCash) ||
		!isNonNegativeInteger(raw.fixedCost) ||
		!isNonEmptyString(raw.productLabel) ||
		!isNonNegativeInteger(raw.unitPrice) ||
		!isNonNegativeInteger(raw.unitsSold)
	) {
		return null;
	}
	return {
		label: raw.label.trim(),
		closingCash: raw.closingCash,
		reserveGap: raw.reserveGap,
		openingCash: raw.openingCash,
		fixedCost: raw.fixedCost,
		productLabel: raw.productLabel.trim(),
		unitPrice: raw.unitPrice,
		unitsSold: raw.unitsSold
	};
}

function sanitizeNoAction(raw: unknown): NoActionCondition | null {
	if (!isRecord(raw)) return null;
	if (
		!isNonEmptyString(raw.label) ||
		!isSafeInteger(raw.closingCash) ||
		!isSafeInteger(raw.reserveGap) ||
		!isSafeInteger(raw.impact)
	) {
		return null;
	}
	return {
		label: raw.label.trim(),
		closingCash: raw.closingCash,
		reserveGap: raw.reserveGap,
		impact: raw.impact
	};
}

function sanitizeWorkspace(
	raw: unknown,
	expected: LoadWorkspaceInput
): SimulationWorkspaceData | null {
	if (!isRecord(raw)) return null;
	if (
		raw.businessId !== expected.businessId ||
		!isNonEmptyString(raw.businessName) ||
		!isIsoDate(raw.periodStart) ||
		!isNonEmptyString(raw.periodLabel) ||
		!isPositiveInteger(raw.profileVersion) ||
		!isNonNegativeInteger(raw.reserveLimit)
	) {
		return null;
	}

	const versions = sanitizeVersions(raw.versions);
	const risk = sanitizeRisk(raw.risk);
	const baseline = sanitizeBaseline(raw.baseline);
	const noAction = sanitizeNoAction(raw.noAction);
	if (!versions || !risk || !baseline || !noAction) return null;
	if (risk.id !== expected.riskId) return null;
	if (expected.version !== undefined && raw.profileVersion !== expected.version) return null;
	if (!versions.some((item) => item.version === raw.profileVersion)) return null;
	if (baseline.reserveGap !== baseline.closingCash - raw.reserveLimit) return null;
	if (noAction.reserveGap !== noAction.closingCash - raw.reserveLimit) return null;
	if (noAction.impact !== noAction.closingCash - baseline.closingCash) return null;

	return {
		businessId: raw.businessId,
		businessName: raw.businessName.trim(),
		periodStart: raw.periodStart,
		periodLabel: raw.periodLabel.trim(),
		profileVersion: raw.profileVersion,
		reserveLimit: raw.reserveLimit,
		versions,
		risk,
		baseline,
		noAction
	};
}

/**
 * Memvalidasi respons ruang kerja simulasi dan memastikan data milik usaha,
 * risiko, serta versi profil yang diminta.
 */
export function sanitizeWorkspaceResponse(
	raw: unknown,
	expected: LoadWorkspaceInput
): WorkspaceResponse | null {
	if (!isRecord(raw)) return null;

	if (raw.state === 'empty') {
		if (!Array.isArray(raw.missingFields)) return null;
		const missingFields = raw.missingFields.filter(
			(item): item is string => typeof item === 'string' && item.trim().length > 0
		);
		if (missingFields.length !== raw.missingFields.length) return null;
		return { state: 'empty', missingFields };
	}

	if (raw.state === 'ready') {
		const workspace = sanitizeWorkspace(raw.workspace, expected);
		if (!workspace) return null;
		return { state: 'ready', workspace };
	}

	return null;
}
