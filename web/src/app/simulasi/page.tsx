import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SimulasiPageClient } from './SimulasiPageClient';

export const metadata: Metadata = {
	title: 'Ruang Kerja Simulasi — ARSA'
};

export default function SimulasiPage() {
	return (
		<Suspense
			fallback={
				<div className="sim-workspace" aria-busy="true">
					<p>Memuat ruang kerja simulasi…</p>
				</div>
			}
		>
			<SimulasiPageClient />
		</Suspense>
	);
}
