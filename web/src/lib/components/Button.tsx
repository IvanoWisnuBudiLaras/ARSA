import Link from 'next/link';
import type { MouseEventHandler, ReactNode } from 'react';

interface ButtonProps {
	id?: string;
	variant?: 'primary' | 'secondary' | 'ghost';
	href?: string;
	type?: 'button' | 'submit' | 'reset';
	disabled?: boolean;
	fullWidth?: boolean;
	onClick?: MouseEventHandler<HTMLElement>;
	children: ReactNode;
}

export function Button({
	id,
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

	if (href && !disabled) {
		if (href.startsWith('#')) {
			return (
				<a id={id} href={href} className={className} onClick={onClick}>
					{children}
				</a>
			);
		}
		return (
			<Link id={id} href={href} className={className} onClick={onClick}>
				{children}
			</Link>
		);
	}

	return (
		<button id={id} type={type} disabled={disabled} className={className} onClick={onClick}>
			{children}
		</button>
	);
}
