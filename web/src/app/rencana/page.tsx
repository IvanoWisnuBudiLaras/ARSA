import type { Metadata } from 'next';
import { RecoveryChat } from '@/lib/components/rencana/RecoveryChat';

export const metadata: Metadata = {
	title: 'Rencana — ARSA'
};

export default function RencanaPage() {
	return <RecoveryChat />;
}
