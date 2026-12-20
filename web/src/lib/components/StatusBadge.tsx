import type { StatusKind } from '@/lib/contracts/decision';
import { STATUS_LABELS } from '@/lib/utils/format';

interface StatusBadgeProps {
	status: StatusKind;
	label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
	const text = label ?? STATUS_LABELS[status];

	return (
		<span className={`status-badge status-${status}`}>
			<svg
				className="status-icon"
				width="16"
				height="16"
				viewBox="0 0 20 20"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
				focusable="false"
			>
				{status === 'stabil' && (
					<>
						<circle cx="10" cy="10" r="8" />
						<path d="M6.5 10.2l2.3 2.3 4.7-5" />
					</>
				)}
				{status === 'waspada' && (
					<>
						<path d="M10 3l8 14H2L10 3z" />
						<path d="M10 8v4" />
						<path d="M10 14.5h.01" />
					</>
				)}
				{status === 'kritis' && (
					<>
						<polygon points="7,2 13,2 18,7 18,13 13,18 7,18 2,13 2,7" />
						<path d="M10 6.5v4.5" />
						<path d="M10 14h.01" />
					</>
				)}
				{status === 'belum-lengkap' && (
					<>
						<circle cx="10" cy="10" r="8" />
						<path d="M10 9v5" />
						<path d="M10 6h.01" />
					</>
				)}
			</svg>
			<span>{text}</span>
		</span>
	);
}
