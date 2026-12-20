import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AppShell } from '@/lib/components/AppShell';
import '@/lib/styles/tokens.css';
import '@/lib/styles/base.css';
import '@/lib/components/components.css';

export const metadata: Metadata = {
	title: 'ARSA — Asisten Resiliensi dan Strategi Adaptif',
	description: 'Membantu pemilik UMKM memeriksa sisa uang belanja sebelum mengambil keputusan.'
};

export const viewport: Viewport = {
	width: 'device-width',
	initialScale: 1,
	themeColor: '#075985'
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="id">
			<body>
				<AppShell>{children}</AppShell>
			</body>
		</html>
	);
}
