'use client';

import type { ChangeEvent } from 'react';

interface NumberFieldProps {
	id: string;
	label: string;
	value: string;
	onChange: (value: string) => void;
	unitPrefix?: string;
	unitSuffix?: string;
	min?: number;
	max?: number;
	step?: number;
	inputMode?: 'numeric' | 'decimal';
	helper?: string;
	error?: string;
	required?: boolean;
	onReset?: () => void;
	resetLabel?: string;
}

export function NumberField({
	id,
	label,
	value,
	onChange,
	unitPrefix,
	unitSuffix,
	min,
	max,
	step = 1,
	inputMode = 'numeric',
	helper,
	error,
	required = false,
	onReset,
	resetLabel = 'Pulihkan acuan'
}: NumberFieldProps) {
	const helperId = helper ? `${id}-helper` : undefined;
	const errorId = error ? `${id}-error` : undefined;
	const describedBy = [helperId, errorId].filter(Boolean).join(' ') || undefined;

	function handleChange(event: ChangeEvent<HTMLInputElement>) {
		onChange(event.target.value);
	}

	return (
		<div className="field">
			<div className="field-header">
				<label htmlFor={id} className="field-label">
					{label}{' '}
					{required && <span className="field-required">(wajib)</span>}
				</label>
				{onReset && (
					<button type="button" className="field-reset" onClick={onReset}>
						{resetLabel}
					</button>
				)}
			</div>

			<div className={error ? 'field-control has-error' : 'field-control'}>
				{unitPrefix && (
					<span className="field-unit" aria-hidden="true">
						{unitPrefix}
					</span>
				)}
				<input
					id={id}
					type="number"
					inputMode={inputMode}
					min={min}
					max={max}
					step={step}
					required={required}
					value={value}
					onChange={handleChange}
					aria-invalid={Boolean(error)}
					aria-describedby={describedBy}
					className="field-input tabular-num"
				/>
				{unitSuffix && (
					<span className="field-unit field-unit-suffix" aria-hidden="true">
						{unitSuffix}
					</span>
				)}
			</div>

			{helper && (
				<p id={helperId} className="field-helper">
					{helper}
				</p>
			)}
			{error && (
				<p id={errorId} className="field-error" role="alert">
					{error}
				</p>
			)}
		</div>
	);
}
