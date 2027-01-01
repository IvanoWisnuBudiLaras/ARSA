'use client';

import { useSearchParams } from 'next/navigation';
import { SimulationWorkspace } from '@/lib/components/simulasi/SimulationWorkspace';

function normalizeParam(value: string | null): string | undefined {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

export function SimulasiPageClient() {
	const searchParams = useSearchParams();
	const businessId = normalizeParam(searchParams.get('businessId'));
	const riskId = normalizeParam(searchParams.get('riskId') ?? searchParams.get('risiko'));

	return (
		<div className="sim-workspace">
			<SimulationWorkspace businessId={businessId} riskId={riskId} />
		</div>
	);
}
