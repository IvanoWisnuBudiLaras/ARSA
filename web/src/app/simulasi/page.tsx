import type { Metadata } from 'next';
import { SimulasiClient } from './SimulasiClient';

export const metadata: Metadata = {
	title: 'Draf simulasi — ARSA'
};

export default function SimulasiPage() {
	return <SimulasiClient />;
}
