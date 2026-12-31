import type { Metadata } from 'next';
import { AuthPageClient } from '../AuthPageClient';

export const metadata: Metadata = {
	title: 'Masuk — ARSA'
};

export default function MasukPage() {
	return <AuthPageClient mode="masuk" />;
}
