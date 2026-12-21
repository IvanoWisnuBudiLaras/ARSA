'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/components/AppShell';
import { Button } from '@/lib/components/Button';
import { createLogoutFlowController, type LogoutFlowState } from '@/lib/utils/authController';

export default function KeluarPage() {
	const router = useRouter();
	const { status, session, setAuthenticatedSession, clearSession } = useSession();
	const controllerRef = useRef<ReturnType<typeof createLogoutFlowController> | null>(null);
	const [logoutState, setLogoutState] = useState<LogoutFlowState>({
		phase: 'loading',
		targetSession: null,
		error: ''
	});

	useEffect(() => {
		const controller = createLogoutFlowController({
			onStateChange: setLogoutState,
			onSessionLoaded: setAuthenticatedSession,
			onSessionCleared: clearSession,
			onNavigateLogin: () => {
				router.replace('/masuk');
			}
		});
		controllerRef.current = controller;
		setLogoutState(controller.getState());

		return () => {
			controller.dispose();
			controllerRef.current = null;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [router]);

	useEffect(() => {
		const controller = controllerRef.current;
		if (!controller || controller.getState().phase !== 'loading') return;
		if (status === 'authenticated' && session) {
			controller.applySessionSnapshot(session);
		} else if (status === 'anonymous') {
			controller.applySessionSnapshot(null);
		} else if (status === 'unavailable') {
			controller.applySessionUnavailable();
		}
	}, [status, session]);

	const isBusy = logoutState.phase === 'loading' || logoutState.phase === 'signing_out';

	return (
		<section className="auth-layout" aria-labelledby="keluar-heading">
			<div className="auth-card">
				<header className="auth-header">
					<p className="auth-kicker">Akses akun</p>
					<h1 id="keluar-heading">Keluar dari ARSA</h1>
					{logoutState.phase === 'confirm' && (
						<p>Pilih tombol di bawah untuk mengakhiri sesi aktif di peramban ini.</p>
					)}
				</header>

				{logoutState.phase === 'loading' && (
					<p role="status">Memeriksa sesi aktif…</p>
				)}

				{logoutState.phase === 'signing_out' && (
					<p role="status">Sedang mencabut akses sesi…</p>
				)}

				{logoutState.phase === 'confirm' && (
					<div className="auth-actions">
						<Button
							type="button"
							variant="primary"
							fullWidth
							disabled={isBusy}
							onClick={() => void controllerRef.current?.confirmSignOut()}
						>
							Keluar sekarang
						</Button>
						<Button type="button" variant="ghost" fullWidth href="/">
							Batal
						</Button>
					</div>
				)}

				{logoutState.phase === 'get_error' && (
					<>
						<p className="field-error" role="alert">
							{logoutState.error}
						</p>
						<div className="auth-actions">
							<Button
								type="button"
								variant="primary"
								fullWidth
								onClick={() => void controllerRef.current?.retrySignOut()}
							>
								Coba keluar lagi
							</Button>
							<Button type="button" variant="ghost" fullWidth href="/">
								Kembali ke Usaha
							</Button>
						</div>
					</>
				)}

				{logoutState.phase === 'delete_error' && (
					<>
						<p className="field-error" role="alert">
							{logoutState.error}
						</p>
						<div className="auth-actions">
							<Button
								type="button"
								variant="primary"
								fullWidth
								onClick={() => void controllerRef.current?.retrySignOut()}
							>
								Coba keluar lagi
							</Button>
							<Button type="button" variant="ghost" fullWidth href="/">
								Kembali ke Usaha
							</Button>
						</div>
					</>
				)}

				{logoutState.phase === 'session_changed' && (
					<>
						<p className="field-error" role="alert">
							{logoutState.error}
						</p>
						<div className="auth-actions">
							<Button
								type="button"
								variant="primary"
								fullWidth
								onClick={() => void controllerRef.current?.recheckActiveSession()}
							>
								Periksa sesi aktif
							</Button>
							<Button type="button" variant="ghost" fullWidth href="/">
								Kembali ke Usaha
							</Button>
						</div>
					</>
				)}

				{logoutState.phase === 'done' && (
					<p role="status">Mengalihkan ke halaman masuk…</p>
				)}
			</div>
		</section>
	);
}
