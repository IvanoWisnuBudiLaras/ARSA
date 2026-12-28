import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createHttpSimulationWorkspaceAdapter } from '$lib/adapters/simulation-workspace';
import type { WorkspaceResponse } from '$lib/contracts/simulation-workspace';
import { sanitizeWorkspaceResponse } from '$lib/utils/simulation-workspace';

const fixturePath = path.resolve(
	process.cwd(),
	'../tests/fixtures/c-01/simulation-workspace.json'
);
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as {
	scenarios: Record<string, WorkspaceResponse>;
};

const expected = { businessId: 'usaha-aktif', riskId: 'risiko-aktif' };
const originalFetch = globalThis.fetch;

afterEach(() => {
	globalThis.fetch = originalFetch;
});

describe('Ruang kerja simulasi (C-01)', () => {
	it('menampilkan acuan Rp1.300.000 dan tanpa tindakan Rp1.200.000 pada periode sama', () => {
		const parsed = sanitizeWorkspaceResponse(fixture.scenarios['ready-v1'], expected);
		expect(parsed?.state).toBe('ready');
		const workspace = parsed?.workspace;
		expect(workspace).toBeDefined();
		if (!workspace) return;

		expect(workspace.periodLabel).toBe('7–13 Desember 2026');
		expect(workspace.profileVersion).toBe(1);
		expect(workspace.baseline.closingCash).toBe(1300000);
		expect(workspace.noAction.closingCash).toBe(1200000);

		const { openingCash, fixedCost, unitPrice, unitsSold } = workspace.baseline;
		const expectedBaseline =
			openingCash +
			unitsSold * unitPrice -
			fixedCost -
			unitsSold * workspace.risk.previousUnitCost;
		const expectedNoAction =
			openingCash +
			unitsSold * unitPrice -
			fixedCost -
			unitsSold * workspace.risk.newUnitCost;
		expect(expectedBaseline).toBe(1300000);
		expect(expectedNoAction).toBe(1200000);
		expect(workspace.baseline.reserveGap).toBe(expectedBaseline - workspace.reserveLimit);
		expect(workspace.noAction.reserveGap).toBe(expectedNoAction - workspace.reserveLimit);
		expect(workspace.noAction.impact).toBe(expectedNoAction - expectedBaseline);
	});

	it('memuat versi profil 2 hanya saat versi yang diminta cocok', () => {
		const parsed = sanitizeWorkspaceResponse(fixture.scenarios['ready-v2'], {
			...expected,
			version: 2
		});
		expect(parsed?.workspace?.profileVersion).toBe(2);
		expect(parsed?.workspace?.baseline.closingCash).toBe(1350000);
		expect(parsed?.workspace?.noAction.closingCash).toBe(1250000);
		expect(parsed?.workspace?.risk.urgency).toBe('waspada');

		expect(
			sanitizeWorkspaceResponse(fixture.scenarios['ready-v2'], { ...expected, version: 1 })
		).toBeNull();
	});

	it('mengembalikan state kosong dengan daftar isian yang perlu dilengkapi', () => {
		const parsed = sanitizeWorkspaceResponse(fixture.scenarios['empty'], expected);
		expect(parsed).toEqual({
			state: 'empty',
			missingFields: [
				'Harga jual per porsi',
				'Biaya bahan per porsi',
				'Jumlah porsi terjual'
			]
		});
	});

	it('menolak payload usaha lain, risiko lain, versi asing, dan angka tidak aman', () => {
		expect(
			sanitizeWorkspaceResponse(fixture.scenarios['ready-v1'], {
				businessId: 'usaha-lain',
				riskId: 'risiko-aktif'
			})
		).toBeNull();
		expect(
			sanitizeWorkspaceResponse(fixture.scenarios['ready-v1'], {
				businessId: 'usaha-aktif',
				riskId: 'risiko-lain'
			})
		).toBeNull();

		const foreignVersion = structuredClone(fixture.scenarios['ready-v1']);
		foreignVersion.workspace!.profileVersion = 3;
		expect(sanitizeWorkspaceResponse(foreignVersion, expected)).toBeNull();

		for (const invalid of [
			10.5,
			Number.MAX_SAFE_INTEGER + 1,
			Number.NaN,
			Number.POSITIVE_INFINITY,
			'1200000'
		]) {
			const broken = structuredClone(fixture.scenarios['ready-v1']);
			broken.workspace!.noAction!.closingCash = invalid as number;
			expect(sanitizeWorkspaceResponse(broken, expected)).toBeNull();
		}

		const negativeCost = structuredClone(fixture.scenarios['ready-v1']);
		negativeCost.workspace!.risk!.newUnitCost = -1;
		expect(sanitizeWorkspaceResponse(negativeCost, expected)).toBeNull();

		const wrongState = structuredClone(fixture.scenarios['ready-v1']);
		(wrongState as { state: string }).state = 'unknown';
		expect(sanitizeWorkspaceResponse(wrongState, expected)).toBeNull();
	});
});

describe('Adapter HTTP ruang kerja simulasi (C-01)', () => {
	it('meminta ruang kerja tanpa versi lalu dengan ?version=2', async () => {
		const requested: string[] = [];
		globalThis.fetch = (async (input: string | URL | Request) => {
			requested.push(String(input));
			const url = new URL(String(input), 'http://arsa.test');
			const payload =
				url.searchParams.get('version') === '2'
					? fixture.scenarios['ready-v2']
					: fixture.scenarios['ready-v1'];
			return Response.json(payload);
		}) as typeof fetch;

		const adapter = createHttpSimulationWorkspaceAdapter();
		const first = await adapter.loadWorkspace(expected);
		expect(first.ok).toBe(true);
		expect(first.response?.state).toBe('ready');
		expect(first.response?.workspace?.profileVersion).toBe(1);

		const second = await adapter.loadWorkspace({ ...expected, version: 2 });
		expect(second.ok).toBe(true);
		expect(second.response?.workspace?.profileVersion).toBe(2);
		expect(requested).toEqual([
			'/api/v1/businesses/usaha-aktif/risks/risiko-aktif/simulation-workspace',
			'/api/v1/businesses/usaha-aktif/risks/risiko-aktif/simulation-workspace?version=2'
		]);
	});

	it('menolak respons tidak valid dan menangani 404 serta kegagalan jaringan', async () => {
		const adapter = createHttpSimulationWorkspaceAdapter();
		globalThis.fetch = async () =>
			Response.json(fixture.scenarios['ready-v1'].workspace) as Response;
		const invalid = await adapter.loadWorkspace(expected);
		expect(invalid.ok).toBe(false);

		globalThis.fetch = async () => new Response(null, { status: 404 });
		const missing = await adapter.loadWorkspace(expected);
		expect(missing.ok).toBe(false);
		expect(missing.errorMessage).toContain('Risiko');

		globalThis.fetch = async () => {
			throw new TypeError('network');
		};
		const offline = await adapter.loadWorkspace(expected);
		expect(offline.ok).toBe(false);
		expect(offline.errorMessage).toContain('Tidak dapat terhubung');
	});
});
