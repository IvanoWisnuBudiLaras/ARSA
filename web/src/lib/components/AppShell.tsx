'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import type { NavSection } from '@/lib/contracts/decision';
import { NavigationStateProvider } from './NavigationState';
import { getActiveNavigation } from '@/lib/utils/navigation';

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

export function AppShell({ children }: { children: ReactNode }) {
	return (
		<NavigationStateProvider>
			<AppShellLayout>{children}</AppShellLayout>
		</NavigationStateProvider>
	);
}

function AppShellLayout({ children }: { children: ReactNode }) {
	const pathname = usePathname() ?? '/';
	const active: NavSection | null = getActiveNavigation(pathname);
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
