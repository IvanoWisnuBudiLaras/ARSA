'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { evaluationAdapter } from '@/lib/adapters/evaluation';
import type { RecommendationEvaluationContext } from '@/lib/contracts/evaluation';
import { EvaluationForm } from '@/lib/components/EvaluationForm';

export function EvaluationPageClient() {
	const [context, setContext] = useState<RecommendationEvaluationContext | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		let active = true;
		void evaluationAdapter
			.getContext()
			.then((result) => {
				if (active) setContext(result);
			})
			.finally(() => {
				if (active) setIsLoading(false);
			});
		return () => {
			active = false;
		};
	}, []);

	if (isLoading) {
		return (
			<section className="panel evaluation-empty" aria-busy="true" aria-labelledby="evaluation-heading">
				<p className="eyebrow">Hasil usaha</p>
				<h1 id="evaluation-heading">Menyiapkan evaluasi</h1>
				<p role="status">Memeriksa rencana yang dapat dievaluasi…</p>
			</section>
		);
	}

	if (!context) {
		return (
			<section className="panel evaluation-empty" aria-labelledby="evaluation-heading">
				<p className="eyebrow">Hasil usaha</p>
				<h1 id="evaluation-heading">Belum ada rencana untuk dievaluasi</h1>
				<p>
				Evaluasi tersedia setelah Anda menyetujui rekomendasi, menjalankannya, lalu mencatat hasil
				pada minggu yang sama. ARSA belum menemukan rencana seperti itu.
				</p>
				<Link className="arsa-btn arsa-btn-secondary" href="/rencana">
					Lihat rencana
				</Link>
			</section>
		);
	}

	return <EvaluationForm context={context} adapter={evaluationAdapter} />;
}
