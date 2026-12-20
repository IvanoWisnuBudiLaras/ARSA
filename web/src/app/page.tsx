import type { Metadata } from 'next';
import { UsahaHomeClient } from './UsahaHomeClient';

export const metadata: Metadata = {
	title: 'Usaha — ARSA'
};

export default function HomePage() {
	return <UsahaHomeClient />;
}
