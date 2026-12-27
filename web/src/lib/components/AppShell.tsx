'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
	type ReactNode
} from 'react';
import { getSession } from '@/lib/adapters/auth';
import type { AuthSession, SessionStatus } from '@/lib/contracts/auth';
import type { NavSection } from '@/lib/contracts/decision';
import { NavigationStateProvider } from './NavigationState';
import { getActiveNavigation } from '@/lib/utils/navigation';
import { isSessionActive } from '@/lib/utils/auth';

const EXPIRED_SESSION_NOTICE = 'Sesi Anda sudah berakhir. Masuk kembali jika diperlukan.';

const navItems: Array<{ id: NavSection; label: string; href: string }> = [
	{ id: 'usaha', label: 'Usaha', href: '/' },
	{ id: 'risiko', label: 'Risiko', href: '/risiko' },
	{ id: 'rencana', label: 'Rencana', href: '/rencana' }
];

function NavigationLinks({ active }: { active: NavSection | null }) {
	return (
		<ul className="nav-list">
			{navItems.map((item) => {
				const isActive = active === item.id;
				return (
					<li key={item.id}>
						<Link
							href={item.href}
							className={isActive ? 'nav-link is-active' : 'nav-link'}
							aria-current={isActive ? 'page' : undefined}
						>
							{item.label}
						</Link>
					</li>
				);
			})}
		</ul>
	);
}

interface SessionContextValue {
	status: SessionStatus;
	session: AuthSession | null;
	notice: string;
	setAuthenticatedSession: (session: AuthSession) => void;
	clearSession: (notice?: string) => void;
	clearNotice: () => void;
	refreshSession: (options?: { signal?: AbortSignal }) => Promise<AuthSession | null>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
	const context = useContext(SessionContext);
	if (!context) {
		throw new Error('useSession harus dipakai di dalam AppShell.');
	}
	return context;
}

export function AppShell({ children }: { children: ReactNode }) {
	const [status, setStatus] = useState<SessionStatus>('loading');
	const [session, setSession] = useState<AuthSession | null>(null);
	const [notice, setNotice] = useState('');
	const mountedRef = useRef(true);
	const checkVersionRef = useRef(0);
	const expiryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const clearExpiryTimer = useCallback(() => {
		if (expiryTimerRef.current) {
			clearTimeout(expiryTimerRef.current);
			expiryTimerRef.current = null;
		}
	}, []);

	const scheduleExpiry = useCallback((expiresAt: string) => {
		clearExpiryTimer();
		const deadline = Date.parse(expiresAt);
		if (!Number.isFinite(deadline)) return;
		const MAX_TIMEOUT_MS = 2_147_483_647;
		const tick = () => {
			if (!mountedRef.current) return;
			const remaining = deadline - Date.now();
			if (remaining > 0) {
				expiryTimerRef.current = setTimeout(tick, Math.min(remaining, MAX_TIMEOUT_MS));
			} else {
				expiryTimerRef.current = null;
				setSession(null);
				setStatus('anonymous');
				setNotice(EXPIRED_SESSION_NOTICE);
			}
		};
		const remaining = deadline - Date.now();
		if (remaining > 0) {
			expiryTimerRef.current = setTimeout(tick, Math.min(remaining, MAX_TIMEOUT_MS));
		}
	}, [clearExpiryTimer]);

	useEffect(() => {
		mountedRef.current = true;
		const controller = new AbortController();
		const version = ++checkVersionRef.current;

		async function loadInitialSession() {
			try {
				const current = await getSession({ signal: controller.signal });
				if (!mountedRef.current || version !== checkVersionRef.current) return;
				if (current && isSessionActive(current.expiresAt)) {
					setSession(current);
					setStatus('authenticated');
					scheduleExpiry(current.expiresAt);
				} else {
					setSession(null);
					setStatus('anonymous');
					if (current) setNotice(EXPIRED_SESSION_NOTICE);
				}
			} catch {
				if (!mountedRef.current || controller.signal.aborted || version !== checkVersionRef.current) {
					return;
				}
				setSession(null);
				setStatus('unavailable');
			}
		}

		void loadInitialSession();

		return () => {
			mountedRef.current = false;
			controller.abort();
			clearExpiryTimer();
		};
	}, [clearExpiryTimer, scheduleExpiry]);

	const setAuthenticatedSession = useCallback((nextSession: AuthSession) => {
		checkVersionRef.current += 1;
		if (!isSessionActive(nextSession.expiresAt)) {
			setSession(null);
			setStatus('anonymous');
			setNotice(EXPIRED_SESSION_NOTICE);
			return;
		}
		setSession(nextSession);
		setStatus('authenticated');
		setNotice('');
		scheduleExpiry(nextSession.expiresAt);
	}, [scheduleExpiry]);

	const clearSession = useCallback((nextNotice?: string) => {
		checkVersionRef.current += 1;
		clearExpiryTimer();
		setSession(null);
		setStatus('anonymous');
		if (nextNotice !== undefined) {
			setNotice(nextNotice);
		}
	}, [clearExpiryTimer]);

	const clearNotice = useCallback(() => {
		setNotice('');
	}, []);

	const refreshSession = useCallback(async (options?: { signal?: AbortSignal }) => {
		const version = ++checkVersionRef.current;
		try {
			const current = await getSession(options);
			const active = current !== null && isSessionActive(current.expiresAt);
			if (mountedRef.current && version === checkVersionRef.current) {
				clearExpiryTimer();
				if (active) {
					setSession(current);
					setStatus('authenticated');
					scheduleExpiry(current.expiresAt);
				} else {
					setSession(null);
					setStatus('anonymous');
					if (current) setNotice(EXPIRED_SESSION_NOTICE);
				}
			}
			return active ? current : null;
		} catch (error) {
			if (
				mountedRef.current &&
				!options?.signal?.aborted &&
				version === checkVersionRef.current
			) {
				setSession(null);
				setStatus('unavailable');
			}
			throw error;
		}
	}, []);

	return (
		<SessionContext.Provider
			value={{
				status,
				session,
				notice,
				setAuthenticatedSession,
				clearSession,
				clearNotice,
				refreshSession
			}}
		>
			<SessionNavigationShell status={status} session={session}>
				{children}
			</SessionNavigationShell>
		</SessionContext.Provider>
	);
}

function SessionNavigationShell({
	status,
	session,
	children
}: {
	status: SessionStatus;
	session: AuthSession | null;
	children: ReactNode;
}) {
	const ownerId = status === 'authenticated' ? session?.userId ?? null : null;

	return (
		<NavigationStateProvider key={ownerId ?? 'anonymous'} ownerId={ownerId}>
			<AppShellLayout status={status}>{children}</AppShellLayout>
		</NavigationStateProvider>
	);
}

function AppShellLayout({ status, children }: { status: SessionStatus; children: ReactNode }) {
	const pathname = usePathname() ?? '/';
	const active = getActiveNavigation(pathname);
	const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
	const previousPath = useRef(pathname);

	useEffect(() => {
		if (previousPath.current !== pathname) {
			previousPath.current = pathname;
			const rawHash = window.location.hash.slice(1);
			let hashTarget: HTMLElement | null = null;
			if (rawHash) {
				try {
					hashTarget = document.getElementById(decodeURIComponent(rawHash));
				} catch {
					hashTarget = null;
				}
			}
			const main = document.getElementById('konten-utama');
			if (hashTarget && main?.contains(hashTarget)) {
				return;
			}
			main?.focus();
		}
	}, [pathname]);

	return (
		<>
			<a className="skip-link" href="#konten-utama">
				Lompat ke konten utama
			</a>

			<div className="shell">
				<header className="shell-header">
					<div className="arsa-container header-inner">
						<div className="brand-group">
							<Link href="/" className="brand" aria-label="ARSA — Beranda Usaha">
								<svg
									width="32"
									height="32"
									viewBox="0 0 32 32"
									fill="none"
									aria-hidden="true"
									focusable="false"
								>
									<rect width="32" height="32" rx="8" fill="#075985" />
									<path
										d="M8.5 22.5L16 8.5L23.5 22.5"
										stroke="#ffffff"
										strokeWidth="2.5"
										strokeLinecap="round"
										strokeLinejoin="round"
									/>
									<path
										d="M11.8 17.5H20.2"
										stroke="#ffffff"
										strokeWidth="2.5"
										strokeLinecap="round"
									/>
								</svg>
								<span className="brand-text">
									<span className="brand-name">ARSA</span>
									<span className="brand-tagline">Keputusan kas UMKM</span>
								</span>
							</Link>
							<div className="auth-links" aria-label="Akses akun">
								{status === 'loading' ? (
									<span className="auth-session-loading" role="status">
										Memeriksa sesi…
									</span>
								) : status === 'authenticated' ? (
									<Link
										className={
											normalizedPath === '/keluar' ? 'auth-link is-active' : 'auth-link'
										}
										href="/keluar"
										aria-current={normalizedPath === '/keluar' ? 'page' : undefined}
									>
										Keluar
									</Link>
								) : (
									<>
										<Link
											className={
												normalizedPath === '/masuk' ? 'auth-link is-active' : 'auth-link'
											}
											href="/masuk"
											aria-current={normalizedPath === '/masuk' ? 'page' : undefined}
										>
											Masuk
										</Link>
										<Link
											className={
												normalizedPath === '/daftar'
													? 'auth-link auth-link-primary is-active'
													: 'auth-link auth-link-primary'
											}
											href="/daftar"
											aria-current={normalizedPath === '/daftar' ? 'page' : undefined}
										>
											Daftar
										</Link>
									</>
								)}
							</div>
						</div>

						<nav
							aria-label="Navigasi utama"
							className="main-nav main-nav-desktop"
						>
							<NavigationLinks active={active} />
						</nav>
					</div>
				</header>

				<main id="konten-utama" className="shell-main arsa-container" tabIndex={-1}>
					{children}
				</main>

				<nav
					aria-label="Navigasi utama"
					className="main-nav main-nav-mobile"
				>
					<NavigationLinks active={active} />
				</nav>

				<footer className="shell-footer">
					<div className="arsa-container footer-inner">
						<p>
							ARSA membantu pemilik usaha memeriksa sisa uang belanja sebelum mengambil keputusan.
						</p>
					</div>
				</footer>
			</div>
		</>
	);
}
