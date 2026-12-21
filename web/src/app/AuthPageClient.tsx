'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/components/AppShell';
import { Button } from '@/lib/components/Button';
import type { AuthMode } from '@/lib/contracts/auth';
import { createAuthFlowController, type AuthFlowState } from '@/lib/utils/authController';

interface AuthPageClientProps {
	mode: AuthMode;
}

export function AuthPageClient({ mode }: AuthPageClientProps) {
	const router = useRouter();
	const { notice, setAuthenticatedSession, clearSession, clearNotice } = useSession();
	const emailRef = useRef<HTMLInputElement>(null);
	const codeRef = useRef<HTMLInputElement>(null);
	const controllerRef = useRef<ReturnType<typeof createAuthFlowController> | null>(null);
	const [state, setState] = useState<AuthFlowState>({
		mode,
		email: '',
		code: '',
		challengeId: '',
		challengeEmail: '',
		expiresAt: '',
		emailError: '',
		codeError: '',
		status: mode === 'masuk' ? notice : '',
		busy: false,
		busyAction: null,
		pendingConfirmSession: null
	});

	useEffect(() => {
		const controller = createAuthFlowController({
			mode,
			initialStatus: mode === 'masuk' ? notice : '',
			onStateChange: setState,
			onClearNotice: clearNotice,
			onSessionConfirmed: setAuthenticatedSession,
			onSessionCleared: clearSession,
			onNavigateHome: () => {
				router.push('/');
			},
			onNavigateLogin: () => {
				router.replace('/masuk');
			},
			onFocusEmail: () => {
				window.requestAnimationFrame(() => emailRef.current?.focus());
			},
			onFocusCode: () => {
				window.requestAnimationFrame(() => codeRef.current?.focus());
			}
		});
		controllerRef.current = controller;
		setState(controller.getState());

		return () => {
			controller.dispose();
			controllerRef.current = null;
		};
		// Controller dibuat ulang hanya saat mode halaman berubah atau komponen dilepas.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [mode, router]);

	function handleChallenge(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		void controllerRef.current?.submitChallenge();
	}

	function handleVerify(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		void controllerRef.current?.submitVerify();
	}

	const title = mode === 'masuk' ? 'Masuk ke ARSA' : 'Daftar untuk memakai ARSA';
	const lead =
		mode === 'masuk'
			? 'Gunakan alamat yang terdaftar pada usaha Anda.'
			: 'Mulai dengan alamat kontak yang dapat Anda buka.';
	const visibleStatus = state.status || (mode === 'masuk' ? notice : '');
	const hasActiveChallenge = Boolean(state.challengeId);

	return (
		<section className="auth-layout" aria-labelledby="auth-heading">
			<div className="auth-card">
				<header className="auth-header">
					<p className="auth-kicker">{mode === 'masuk' ? 'Akses pemilik' : 'Akun baru'}</p>
					<h1 id="auth-heading">{title}</h1>
					<p>{lead}</p>
				</header>

				<form className="auth-form" onSubmit={handleChallenge} noValidate>
					<div className="field">
						<label className="field-label" htmlFor="email">
							Alamat email <span className="field-required">(wajib)</span>
						</label>
						<div className={state.emailError ? 'field-control has-error' : 'field-control'}>
							<input
								ref={emailRef}
								id="email"
								className="auth-input"
								type="email"
								inputMode="email"
								autoComplete="email"
								value={state.email}
								onChange={(event) => controllerRef.current?.setEmail(event.target.value)}
								aria-invalid={Boolean(state.emailError)}
								aria-describedby={state.emailError ? 'email-error' : 'email-helper'}
							/>
						</div>
						<p id="email-helper" className="field-helper">
							Alamat ini hanya dipakai untuk memverifikasi akses Anda.
						</p>
						{state.emailError && (
							<p id="email-error" className="field-error" role="alert">
								{state.emailError}
							</p>
						)}
					</div>

					<Button type="submit" variant="primary" fullWidth disabled={state.busy}>
						{state.busy && state.busyAction === 'challenge'
							? 'Mengirim...'
							: hasActiveChallenge
								? 'Kirim ulang kode'
								: 'Kirim kode masuk'}
					</Button>
				</form>

				{hasActiveChallenge && (
					<form className="auth-form auth-verify" onSubmit={handleVerify} noValidate>
						<p className="auth-target-email">
							Masukkan kode yang dikirim ke <strong>{state.challengeEmail}</strong>.
						</p>
						<div className="field">
							<label className="field-label" htmlFor="kode">
								Kode sekali pakai <span className="field-required">(wajib)</span>
							</label>
							<div className={state.codeError ? 'field-control has-error' : 'field-control'}>
								<input
									ref={codeRef}
									id="kode"
									className="auth-input"
									type="text"
									inputMode="numeric"
									autoComplete="one-time-code"
									value={state.code}
									disabled={Boolean(state.pendingConfirmSession)}
									onChange={(event) => controllerRef.current?.setCode(event.target.value)}
									aria-invalid={Boolean(state.codeError)}
									aria-describedby={state.codeError ? 'kode-error' : 'kode-helper'}
								/>
							</div>
							<p id="kode-helper" className="field-helper">
								{state.expiresAt
									? `Kode berlaku sampai ${new Date(state.expiresAt).toLocaleString('id-ID')}.`
									: 'Masukkan kode yang baru dikirim.'}
							</p>
							{state.codeError && (
								<p id="kode-error" className="field-error" role="alert">
									{state.codeError}
								</p>
							)}
						</div>
						<div className="auth-actions">
							{state.pendingConfirmSession ? (
								<Button
									type="button"
									variant="primary"
									fullWidth
									disabled={state.busy}
									onClick={() => void controllerRef.current?.retryConfirmSession()}
								>
									{state.busy && state.busyAction === 'confirm'
										? 'Memastikan sesi...'
										: 'Periksa ulang sesi'}
								</Button>
							) : (
								<Button type="submit" variant="primary" fullWidth disabled={state.busy}>
									{state.busy && state.busyAction === 'verify'
										? 'Memeriksa...'
										: 'Lanjutkan'}
								</Button>
							)}
							<Button
								type="button"
								variant="ghost"
								fullWidth
								onClick={() => controllerRef.current?.changeEmail()}
							>
								Ganti alamat email
							</Button>
						</div>
					</form>
				)}

				{visibleStatus && (
					<p className="auth-status" role="status">
						{visibleStatus}
					</p>
				)}
			</div>
		</section>
	);
}
