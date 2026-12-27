'use client';

import React from 'react';
import type { EvaluationAdapter, EvaluationContext } from '$lib/contracts/evaluation';
import { EvaluationForm } from './EvaluationForm';
import { Button } from './Button';

export type EvaluationPageState =
	| { state: 'loading' }
	| { state: 'empty' }
	| { state: 'error'; message: string }
	| { state: 'ready'; context: EvaluationContext };

interface EvaluationPageClientProps {
	state: EvaluationPageState;
	adapter?: Pick<EvaluationAdapter, 'saveOutcome'>;
}

export function EvaluationPageClient({ state, adapter }: EvaluationPageClientProps) {
	if (state.state === 'loading') {
		return (
			<section className="evaluation-state" aria-busy="true" role="status">
				<h1>Memuat hasil rencana</h1>
				<p>Data evaluasi sedang dimuat.</p>
			</section>
		);
	}

	if (state.state === 'error') {
		return (
			<section className="evaluation-state" aria-labelledby="evaluation-error-heading">
				<h1 id="evaluation-error-heading">Hasil rencana belum bisa dimuat</h1>
				<p className="form-error" role="alert">
					{state.message}
				</p>
				<Button href="/evaluasi" variant="secondary">
					Coba muat ulang
				</Button>
			</section>
		);
	}

	if (state.state === 'empty') {
		return (
			<section className="evaluation-layout" aria-labelledby="evaluation-heading">
				<header className="evaluation-heading">
					<h1 id="evaluation-heading">Evaluasi hasil usaha</h1>
					<p className="evaluation-intro-copy">
						Bandingkan kas yang tercatat dengan perkiraan rencana pada minggu yang sama.
					</p>
				</header>

				<section className="panel evaluation-empty" aria-labelledby="evaluation-empty-heading">
					<div className="panel-head">
						<h2 id="evaluation-empty-heading">Belum ada rencana yang siap dievaluasi</h2>
						<p className="panel-desc">
							Rencana yang disetujui belum tersedia untuk diperiksa.
						</p>
					</div>
					<Button href="/rencana" variant="secondary">
						Buka Rencana
					</Button>
				</section>
			</section>
		);
	}

	if (!adapter) {
		return (
			<section className="evaluation-state" aria-labelledby="evaluation-error-heading">
				<h1 id="evaluation-error-heading">Hasil belum bisa disimpan</h1>
				<p className="form-error" role="alert">
					Pencatatan hasil belum tersedia. Draf tidak disimpan.
				</p>
			</section>
		);
	}

	return <EvaluationForm context={state.context} adapter={adapter} />;
}
