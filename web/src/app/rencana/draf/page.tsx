import type { Metadata } from 'next';
import { ActionPlanView } from '@/lib/components/rencana/ActionPlanView';

export const metadata: Metadata = {
	title: 'Draf Rencana — ARSA'
};

export default function DrafRencanaPage() {
	return <ActionPlanView />;
}
