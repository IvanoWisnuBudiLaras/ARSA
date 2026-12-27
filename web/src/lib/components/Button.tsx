import Link from 'next/link';
import type { MouseEventHandler, ReactNode } from 'react';
import { sanitizeInternalHref } from '@/lib/utils/navigation';

interface ButtonProps {
	variant?: 'primary' | 'secondary' | 'ghost';
	href?: string;
	type?: 'button' | 'submit' | 'reset';
	disabled?: boolean;
	fullWidth?: boolean;
	onClick?: MouseEventHandler<HTMLElement>;
	children: ReactNode;
}

export function Button({
	variant = 'primary',
	href,
	type = 'button',
	disabled = false,
	fullWidth = false,
	onClick,
	children
}: ButtonProps) {
	const className = ['arsa-btn', `arsa-btn-${variant}`, fullWidth ? 'arsa-btn-full' : '']
		.filter(Boolean)
		.join(' ');

	if (href !== undefined) {
		const safeHref = sanitizeInternalHref(href);
		if (!safeHref) {
			return (
				<button type="button" disabled className={className}>
					{children}
				</button>
			);
		}
		if (!disabled) {
			if (safeHref.startsWith('#')) {
				return (
					<a href={safeHref} className={className} onClick={onClick}>
						{children}
					</a>
				);
			}
			return (
				<Link href={safeHref} className={className} onClick={onClick}>
					{children}
				</Link>
			);
		}
	}

	return (
		<button type={type} disabled={disabled} className={className} onClick={onClick}>
			{children}
		</button>
	);
}
