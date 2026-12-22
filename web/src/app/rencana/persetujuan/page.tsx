import type { Metadata } from 'next';
import { ApprovalPanel } from '@/lib/components/rencana/ApprovalPanel';

export const metadata: Metadata = {
	title: 'Persetujuan Rencana — ARSA'
};

export default function PersetujuanPage() {
	return <ApprovalPanel />;
}
