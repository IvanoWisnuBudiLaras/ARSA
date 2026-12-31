import type {
	SimulationParameterAdapter,
	SimulationParameterContext,
	SimulationParameterResult,
	SimulationParameterValues
} from '@/lib/contracts/simulation-parameters';
import { isValidContext, isValidResult } from '@/lib/utils/simulation-parameters';

export class SimulationParameterError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'SimulationParameterError';
	}
}

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '');

function buildUrl(path: string): string {
	return `${API_BASE}${path}`;
}

export const httpSimulationParameterAdapter: SimulationParameterAdapter = {
	async loadContext(signal?: AbortSignal): Promise<SimulationParameterContext> {
		let response: Response;
		try {
			response = await fetch(buildUrl('/api/v1/simulation/parameters'), {
				method: 'GET',
				headers: { Accept: 'application/json' },
				signal
			});
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') throw error;
			throw new SimulationParameterError(
				'Tidak bisa memuat angka acuan saat ini. Periksa koneksi lalu coba lagi.'
			);
		}

		if (!response.ok) {
			throw new SimulationParameterError(
				'Angka acuan simulasi belum tersedia. Silakan coba beberapa saat lagi.'
			);
		}

		let payload: unknown;
		try {
			payload = await response.json();
		} catch {
			throw new SimulationParameterError(
				'Format data acuan tidak sesuai. Silakan muat ulang halaman.'
			);
		}

		if (!isValidContext(payload)) {
			throw new SimulationParameterError(
				'Data acuan simulasi belum lengkap. Silakan muat ulang halaman.'
			);
		}

		return payload;
	},

	async recalculate(
		parameters: SimulationParameterValues,
		signal?: AbortSignal
	): Promise<SimulationParameterResult> {
		let response: Response;
		try {
			response = await fetch(buildUrl('/api/v1/simulation/recalculate'), {
				method: 'POST',
				headers: {
					Accept: 'application/json',
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(parameters),
				signal
			});
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') throw error;
			throw new SimulationParameterError(
				'Perhitungan gagal dikirim. Periksa koneksi lalu coba hitung ulang.'
			);
		}

		if (!response.ok) {
			throw new SimulationParameterError(
				'Perhitungan belum dapat diproses. Nilai acuan sebelumnya tetap disimpan.'
			);
		}

		let payload: unknown;
		try {
			payload = await response.json();
		} catch {
			throw new SimulationParameterError(
				'Hasil perhitungan tidak terbaca. Nilai acuan sebelumnya tetap disimpan.'
			);
		}

		if (!isValidResult(payload)) {
			throw new SimulationParameterError(
				'Hasil perhitungan belum lengkap. Nilai acuan sebelumnya tetap disimpan.'
			);
		}

		return payload;
	}
};
