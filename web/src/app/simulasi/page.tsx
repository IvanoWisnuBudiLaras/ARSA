import type { Metadata } from 'next';
import { SimulationWorkspace } from '@/lib/components/simulasi/SimulationWorkspace';

export const metadata: Metadata = {
	title: 'Ruang Kerja Simulasi — ARSA'
};

export default function SimulasiPage() {
	return (
		<div className="sim-workspace">
			<SimulationWorkspace />
		</div>
	);
}
