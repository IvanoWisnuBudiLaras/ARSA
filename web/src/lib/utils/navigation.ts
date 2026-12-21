import type { NavSection } from '@/lib/contracts/decision';

export function getActiveNavigation(pathname: string): NavSection {
	if (pathname.startsWith('/risiko') || pathname.startsWith('/simulasi')) return 'risiko';
	if (pathname.startsWith('/rencana')) return 'rencana';
	return 'usaha';
}
