import type { Metadata } from 'next';
import { DecisionHistoryPanel } from '@/lib/components/riwayat/DecisionHistoryPanel';

export const metadata: Metadata = {
	title: 'Riwayat Keputusan — ARSA'
};

export default function RiwayatPage() {
	return <DecisionHistoryPanel />;
}
