import type { Metadata } from 'next';
import { AuthPageClient } from '../AuthPageClient';

export const metadata: Metadata = {
	title: 'Daftar — ARSA'
};

export default function DaftarPage() {
	return <AuthPageClient mode="daftar" />;
}
