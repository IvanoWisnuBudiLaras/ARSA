'use client';

import { useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { EarlyWarningList } from '@/lib/components/EarlyWarningList';
import type { EarlyWarningViewData } from '@/lib/contracts/alerts';
import { parseRiskIdParam } from '@/lib/utils/alerts';

interface RisikoPageClientProps {
	data: EarlyWarningViewData;
}

export function RisikoPageClient({ data }: RisikoPageClientProps) {
	const searchParams = useSearchParams();
	const initialRiskId = parseRiskIdParam(searchParams.get('risiko'));

	const handleCloseRisk = useCallback(() => {
		const url = new URL(window.location.href);
		if (!url.searchParams.has('risiko')) return;
		url.searchParams.delete('risiko');
		const nextHref = `${url.pathname}${url.search}${url.hash}`;
		window.history.replaceState(window.history.state, '', nextHref);
	}, []);

	return (
		<EarlyWarningList
			data={data}
			initialRiskId={initialRiskId}
			onCloseRisk={handleCloseRisk}
		/>
	);
}
