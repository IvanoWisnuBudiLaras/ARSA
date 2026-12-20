'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSession, signOut } from '@/lib/adapters/auth';

export default function KeluarPage() {
	const router = useRouter();
	const started = useRef(false);
	const [error, setError] = useState('');

	useEffect(() => {
		if (started.current) return;
		started.current = true;

		async function logout() {
			try {
				const session = await getSession();
				if (session) await signOut(session.csrfToken);
				router.replace('/masuk');
				router.refresh();
			} catch {
				setError(
					'Sesi belum dapat dicabut. Tutup halaman ini atau coba keluar kembali.'
				);
			}
		}

		void logout();
	}, [router]);

	return (
		<section className="auth-layout" aria-labelledby="keluar-heading">
			<div className="auth-card">
				<h1 id="keluar-heading">Keluar dari ARSA</h1>
				{error ? (
					<p className="field-error" role="alert">
						{error}
					</p>
				) : (
					<p role="status">Sedang mencabut akses sesi...</p>
				)}
			</div>
		</section>
	);
}
