'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { requestChallenge, verifyChallenge, type AuthApiError } from '@/lib/adapters/auth';
import type { AuthMode } from '@/lib/contracts/auth';
import { isValidAuthCode, isValidEmail } from '@/lib/utils/auth';
import { Button } from '@/lib/components/Button';

interface AuthPageClientProps {
	mode: AuthMode;
}

export function AuthPageClient({ mode }: AuthPageClientProps) {
	const router = useRouter();
	const emailRef = useRef<HTMLInputElement>(null);
	const codeRef = useRef<HTMLInputElement>(null);
	const activeRequest = useRef(false);
	const [email, setEmail] = useState('');
	const [code, setCode] = useState('');
	const [challengeId, setChallengeId] = useState('');
	const [expiresAt, setExpiresAt] = useState('');
	const [emailError, setEmailError] = useState('');
	const [codeError, setCodeError] = useState('');
	const [status, setStatus] = useState('');
	const [busy, setBusy] = useState(false);

	async function handleChallenge(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (activeRequest.current) return;

		const normalized = email.trim();
		if (!isValidEmail(normalized)) {
			setEmailError('Masukkan alamat email yang lengkap.');
			emailRef.current?.focus();
			return;
		}

		activeRequest.current = true;
		setBusy(true);
		setEmailError('');
		setCodeError('');
		setStatus('');
		try {
			const challenge = await requestChallenge(normalized);
			setChallengeId(challenge.challengeId);
			setExpiresAt(challenge.expiresAt);
			setStatus('Jika alamat dapat digunakan, kode masuk sudah dikirim. Periksa kotak masuk atau folder spam.');
			window.requestAnimationFrame(() => codeRef.current?.focus());
		} catch (error) {
			const apiError = error as AuthApiError;
			setEmailError(apiError.message);
			emailRef.current?.focus();
		} finally {
			activeRequest.current = false;
			setBusy(false);
		}
	}

	async function handleVerify(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (activeRequest.current) return;
		if (!isValidAuthCode(code)) {
			setCodeError('Masukkan kode sekali pakai.');
			codeRef.current?.focus();
			return;
		}
		if (!challengeId) {
			setCodeError('Minta kode baru terlebih dahulu.');
			emailRef.current?.focus();
			return;
		}

		activeRequest.current = true;
		setBusy(true);
		setCodeError('');
		setStatus('');
		try {
			await verifyChallenge(challengeId, code.trim());
			router.push('/');
			router.refresh();
		} catch (error) {
			const apiError = error as AuthApiError;
			if (apiError.code === 'HTTP_401' || apiError.code === 'UNAUTHENTICATED') {
				setStatus('Sesi berakhir. Masuk kembali dengan alamat Anda.');
				router.replace('/masuk');
			} else {
				setCodeError(apiError.message);
				codeRef.current?.focus();
			}
		} finally {
			activeRequest.current = false;
			setBusy(false);
		}
	}

	const title = mode === 'masuk' ? 'Masuk ke ARSA' : 'Daftar untuk memakai ARSA';
	const lead =
		mode === 'masuk'
			? 'Gunakan alamat yang terdaftar pada usaha Anda.'
			: 'Mulai dengan alamat kontak yang dapat Anda buka.';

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
						<div className={emailError ? 'field-control has-error' : 'field-control'}>
							<input
								ref={emailRef}
								id="email"
								className="auth-input"
								type="email"
								inputMode="email"
								autoComplete="email"
								value={email}
								onChange={(event) => setEmail(event.target.value)}
								aria-invalid={Boolean(emailError)}
								aria-describedby={emailError ? 'email-error' : 'email-helper'}
							/>
						</div>
						<p id="email-helper" className="field-helper">
							Alamat ini hanya dipakai untuk memverifikasi akses Anda.
						</p>
						{emailError && (
							<p id="email-error" className="field-error" role="alert">
								{emailError}
							</p>
						)}
					</div>

					<Button type="submit" variant="primary" fullWidth disabled={busy}>
						{busy && !challengeId ? 'Mengirim...' : 'Kirim kode masuk'}
					</Button>
				</form>

				{challengeId && (
					<form className="auth-form auth-verify" onSubmit={handleVerify} noValidate>
						<div className="field">
							<label className="field-label" htmlFor="kode">
								Kode sekali pakai <span className="field-required">(wajib)</span>
							</label>
							<div className={codeError ? 'field-control has-error' : 'field-control'}>
								<input
									ref={codeRef}
									id="kode"
									className="auth-input"
									type="text"
									inputMode="numeric"
									autoComplete="one-time-code"
									value={code}
									onChange={(event) => setCode(event.target.value)}
									aria-invalid={Boolean(codeError)}
									aria-describedby={codeError ? 'kode-error' : 'kode-helper'}
								/>
							</div>
							<p id="kode-helper" className="field-helper">
								{expiresAt
									? `Kode berlaku sampai ${new Date(expiresAt).toLocaleString('id-ID')}.`
									: 'Masukkan kode yang baru dikirim.'}
							</p>
							{codeError && (
								<p id="kode-error" className="field-error" role="alert">
									{codeError}
								</p>
							)}
						</div>
						<Button type="submit" variant="primary" fullWidth disabled={busy}>
							{busy ? 'Memeriksa...' : 'Lanjutkan'}
						</Button>
					</form>
				)}

				{status && (
					<p className="auth-status" role="status">
						{status}
					</p>
				)}
			</div>
		</section>
	);
}
