import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	getSession,
	normalizeAuthError,
	requestChallenge,
	signOut,
	verifyChallenge
} from '$lib/adapters/auth';
import {
	generateUuid,
	getActiveNavSection,
	isValidAuthCode,
	isValidDateTime,
	isValidEmail,
	isSessionActive,
	isValidUuid,
	resolveApiBaseUrl
} from '$lib/utils/auth';
import {
	createAuthFlowController,
	createLogoutFlowController
} from '$lib/utils/authController';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_V4_RE =
	/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const VALID_CHALLENGE = {
	challenge_id: '00000000-0000-4000-8000-000000000010',
	expires_at: '2026-12-07T08:25:00+07:00'
};
const VALID_SESSION = {
	user_id: '00000000-0000-4000-8000-000000000001',
	expires_at: '2026-12-07T09:15:00+07:00',
	csrf_token: 'csrf-sintetis-abc'
};

interface AuthBusiness {
	id: string;
	name: string;
	actors: Array<{ id: string; role: string }>;
}

interface AuthScenario {
	id: string;
	email?: string;
	now?: string;
	initialChallenge?: { challenge_id: string; expires_at: string };
	response?: {
		status: number;
		contentType?: string;
		body?: unknown;
	};
	session?: {
		user_id: string;
		expires_at: string;
		csrf_token: string;
	};
}

const fixtureDir = path.resolve(process.cwd(), '../tests/fixtures/core-04');
const businesses = JSON.parse(
	readFileSync(path.join(fixtureDir, 'businesses.json'), 'utf8')
) as { businesses: AuthBusiness[] };
const scenarioFixture = JSON.parse(
	readFileSync(path.join(fixtureDir, 'scenarios.json'), 'utf8')
) as { fixedClock: string; scenarios: AuthScenario[] };

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json', ...headers }
	});
}

function getScenario(id: string): AuthScenario {
	const found = scenarioFixture.scenarios.find((scenario) => scenario.id === id);
	expect(found, `Skenario wajib ${id} tidak ditemukan di fixture`).toBeDefined();
	return found!;
}

function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (reason?: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

describe('Fixture dan utilitas autentikasi CORE-04', () => {
	it('menyediakan dua usaha sintetis terpisah dan jam tetap untuk kedaluwarsa', () => {
		expect(businesses.businesses.map((business) => business.name)).toEqual([
			'Warung Nasi',
			'Kedai Kopi'
		]);
		expect(businesses.businesses[0].id).not.toBe(businesses.businesses[1].id);
		for (const business of businesses.businesses) {
			expect(business.actors.map((actor) => actor.role)).toContain('pemilik');
			expect(business.actors.map((actor) => actor.role)).toContain('pencatat');
		}

		const expired = getScenario('kode-kedaluwarsa');
		expect(isValidDateTime(expired.now)).toBe(true);
		expect(isValidDateTime(expired.initialChallenge?.expires_at)).toBe(true);
		expect(Date.parse(expired.initialChallenge!.expires_at)).toBeLessThan(
			Date.parse(expired.now!)
		);
	});

	it('memvalidasi email, kode, UUID, dan date-time secara ketat', () => {
		expect(isValidEmail('pemilik@example.invalid')).toBe(true);
		expect(isValidEmail('')).toBe(false);
		expect(isValidEmail('alamat-tidak-lengkap')).toBe(false);
		expect(isValidEmail('pemilik..ganda@example.invalid')).toBe(false);
		expect(isValidAuthCode('123456')).toBe(true);
		expect(isValidAuthCode('   ')).toBe(false);
		expect(isValidAuthCode('x'.repeat(2001))).toBe(false);
		expect(isValidUuid(VALID_CHALLENGE.challenge_id)).toBe(true);
		expect(isValidUuid('bukan-uuid')).toBe(false);
		expect(isValidDateTime('2026-12-07T08:15:00+07:00')).toBe(true);
		expect(isValidDateTime('2026-02-30T08:15:00Z')).toBe(false);
		expect(isValidDateTime('2026-12-07')).toBe(false);
	});

	it('menganggap sesi aktif hanya sebelum batas kedaluwarsa', () => {
		const expiresAt = '2026-12-07T08:25:00+07:00';
		expect(isSessionActive(expiresAt, new Date('2026-12-07T08:24:59+07:00'))).toBe(true);
		expect(isSessionActive(expiresAt, new Date('2026-12-07T08:25:00+07:00'))).toBe(false);
		expect(isSessionActive(expiresAt, new Date('2026-12-07T08:25:01+07:00'))).toBe(false);
	});

	it('menghasilkan fallback UUID v4 valid saat crypto.randomUUID tidak tersedia', () => {
		const original = Object.getOwnPropertyDescriptor(globalThis.crypto, 'randomUUID');
		Object.defineProperty(globalThis.crypto, 'randomUUID', {
			value: undefined,
			configurable: true
		});
		try {
			const generated = generateUuid();
			expect(generated).toMatch(UUID_V4_RE);
		} finally {
			if (original) {
				Object.defineProperty(globalThis.crypto, 'randomUUID', original);
			}
		}
	});

	it('memvalidasi NEXT_PUBLIC_API_BASE_URL untuk build rilis', () => {
		expect(resolveApiBaseUrl(undefined)).toBe('/v1');
		expect(resolveApiBaseUrl('')).toBe('/v1');
		expect(resolveApiBaseUrl('/v1/')).toBe('/v1');
		expect(resolveApiBaseUrl('/api/v1')).toBe('/api/v1');
		expect(resolveApiBaseUrl('https://api.example.invalid/v1/')).toBe(
			'https://api.example.invalid/v1'
		);
		expect(() => resolveApiBaseUrl('http://api.example.invalid/v1', true)).toThrow();
		expect(() => resolveApiBaseUrl('//evil.example.invalid/v1', true)).toThrow();
		expect(() => resolveApiBaseUrl('https://api.example.invalid', true)).toThrow();
		expect(() => resolveApiBaseUrl('https://user:pass@api.example.invalid/v1', true)).toThrow();
		expect(() => resolveApiBaseUrl('https://api.example.invalid/v1?x=1', true)).toThrow();
		expect(resolveApiBaseUrl('http://localhost:8000/v1', false)).toBe(
			'http://localhost:8000/v1'
		);
	});

	it('tidak menandai Usaha aktif pada rute autentikasi', () => {
		expect(getActiveNavSection('/')).toBe('usaha');
		expect(getActiveNavSection('/risiko')).toBe('risiko');
		expect(getActiveNavSection('/rencana')).toBe('rencana');
		expect(getActiveNavSection('/masuk')).toBeNull();
		expect(getActiveNavSection('/daftar')).toBeNull();
		expect(getActiveNavSection('/keluar')).toBeNull();
		expect(getActiveNavSection('/risiko-lain')).toBeNull();
	});
});

describe('Adapter HTTP autentikasi CORE-04', () => {
	beforeEach(() => {
		vi.stubGlobal('fetch', vi.fn());
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('mengirim UUID Idempotency-Key dan memvalidasi payload challenge 202', async () => {
		const fetchMock = vi.mocked(fetch);
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_CHALLENGE, 202));

		const result = await requestChallenge('pemilik@example.invalid');
		expect(result).toEqual({
			challengeId: VALID_CHALLENGE.challenge_id,
			expiresAt: VALID_CHALLENGE.expires_at
		});

		const [, init] = fetchMock.mock.calls[0];
		const headers = init?.headers as Record<string, string>;
		expect(init?.method).toBe('POST');
		expect(init?.credentials).toBe('include');
		expect(headers['Idempotency-Key']).toMatch(UUID_RE);

		const invalidResponses = [
			jsonResponse(VALID_CHALLENGE, 200),
			new Response('<html>fallback</html>', {
				status: 202,
				headers: { 'content-type': 'text/html' }
			}),
			new Response('{rusak', {
				status: 202,
				headers: { 'content-type': 'application/json' }
			}),
			jsonResponse({}, 202),
			jsonResponse({ ...VALID_CHALLENGE, challenge_id: 'bukan-uuid' }, 202),
			jsonResponse({ ...VALID_CHALLENGE, extra: true }, 202)
		];
		for (const response of invalidResponses) {
			fetchMock.mockResolvedValueOnce(response);
			await expect(requestChallenge('pemilik@example.invalid')).rejects.toMatchObject({
				code: 'INVALID_RESPONSE'
			});
		}
	});

	it('menolak payload verifikasi 200 dan getSession 200 yang tidak valid sesuai OpenAPI', async () => {
		const fetchMock = vi.mocked(fetch);
		const invalidPayloads = [
			new Response('<html><body>OK</body></html>', {
				status: 200,
				headers: { 'content-type': 'text/html' }
			}),
			new Response('{bukan-json', {
				status: 200,
				headers: { 'content-type': 'application/json' }
			}),
			jsonResponse({}, 200),
			jsonResponse({ user_id: VALID_SESSION.user_id, expires_at: VALID_SESSION.expires_at }, 200),
			jsonResponse({ ...VALID_SESSION, csrf_token: '   ' }, 200),
			jsonResponse({ ...VALID_SESSION, csrf_token: 't'.repeat(2001) }, 200),
			jsonResponse({ ...VALID_SESSION, user_id: 'tidak-valid' }, 200),
			jsonResponse({ ...VALID_SESSION, expires_at: '2026-02-31T00:00:00Z' }, 200),
			jsonResponse({ ...VALID_SESSION, asing: 1 }, 200)
		];

		for (const response of invalidPayloads) {
			fetchMock.mockResolvedValueOnce(response.clone());
			await expect(
				verifyChallenge(VALID_CHALLENGE.challenge_id, '123456')
			).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });

			fetchMock.mockResolvedValueOnce(response.clone());
			await expect(getSession()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
		}

		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_SESSION, 200));
		expect(await verifyChallenge(VALID_CHALLENGE.challenge_id, '123456')).toEqual({
			userId: VALID_SESSION.user_id,
			expiresAt: VALID_SESSION.expires_at,
			csrfToken: VALID_SESSION.csrf_token
		});

		fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'UNAUTHENTICATED' }, 401));
		expect(await getSession()).toBeNull();
	});

	it('memperlakukan DELETE /session 204 dan 401 sebagai akhir sesi, serta menolak 200 HTML', async () => {
		const fetchMock = vi.mocked(fetch);

		fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
		expect(await signOut('csrf-token-valid')).toBe('revoked');

		fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'UNAUTHENTICATED' }, 401));
		expect(await signOut('csrf-token-valid')).toBe('already_expired');

		fetchMock.mockResolvedValueOnce(
			new Response('<html>ok</html>', { status: 200, headers: { 'content-type': 'text/html' } })
		);
		await expect(signOut('csrf-token-valid')).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });

		fetchMock.mockResolvedValueOnce(
			jsonResponse(
				{ code: 'SERVICE_UNAVAILABLE', message: 'internal db error', request_id: VALID_SESSION.user_id },
				503
			)
		);
		await expect(signOut('csrf-token-valid')).rejects.toMatchObject({
			code: 'SERVICE_UNAVAILABLE'
		});
	});

	it('menormalkan error jaringan, Retry-After, dan menyembunyikan body.message mentah', async () => {
		const fetchMock = vi.mocked(fetch);
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
		await expect(requestChallenge('pemilik@example.invalid')).rejects.toMatchObject({
			code: 'NETWORK_ERROR',
			message: expect.not.stringContaining('Failed to fetch')
		});

		fetchMock.mockResolvedValueOnce(
			jsonResponse(
				{
					code: 'UNKNOWN_INTERNAL',
					message: 'SQLSTATE 42P01 secret table',
					request_id: VALID_SESSION.user_id
				},
				500
			)
		);
		await expect(requestChallenge('pemilik@example.invalid')).rejects.toMatchObject({
			code: 'UNKNOWN_INTERNAL',
			message: expect.not.stringContaining('SQLSTATE')
		});

		fetchMock.mockResolvedValueOnce(
			jsonResponse(
				{ code: 'RATE_LIMITED', message: 'too fast', request_id: VALID_SESSION.user_id },
				429,
				{ 'retry-after': '30' }
			)
		);
		await expect(requestChallenge('pemilik@example.invalid')).rejects.toMatchObject({
			code: 'RATE_LIMITED',
			message: expect.stringContaining('30 detik')
		});

		expect(normalizeAuthError(new TypeError('NetworkError when attempting to fetch resource')).message)
			.not.toContain('NetworkError');
	});

	it('membatalkan permintaan saat header atau body melewati batas waktu', async () => {
		vi.useFakeTimers();
		const fetchMock = vi.mocked(fetch);

		// Header tidak pernah selesai.
		fetchMock.mockImplementationOnce(
			(_url, init) =>
				new Promise<Response>((_resolve, reject) => {
					init?.signal?.addEventListener('abort', () => {
						reject(new DOMException('Aborted', 'AbortError'));
					});
				})
		);
		const pendingHeaders = requestChallenge('pemilik@example.invalid', { timeoutMs: 200 });
		const headerAssertion = expect(pendingHeaders).rejects.toMatchObject({ code: 'TIMEOUT' });
		await vi.advanceTimersByTimeAsync(250);
		await headerAssertion;

		// Header 200 tiba, tetapi body tidak selesai dibaca.
		fetchMock.mockImplementationOnce(
			(_url, init) =>
				Promise.resolve({
					ok: true,
					status: 200,
					headers: new Headers({ 'content-type': 'application/json' }),
					text: () =>
						new Promise<string>((_resolve, reject) => {
							init?.signal?.addEventListener('abort', () => {
								reject(new DOMException('Aborted', 'AbortError'));
							});
						})
				} as Response)
		);
		const pendingBody = getSession({ timeoutMs: 200 });
		const bodyAssertion = expect(pendingBody).rejects.toMatchObject({ code: 'TIMEOUT' });
		await vi.advanceTimersByTimeAsync(250);
		await bodyAssertion;
	});
});

describe('Alur formulir autentikasi CORE-04 (UI-01..UI-05)', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(scenarioFixture.fixedClock));
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('memfokuskan email dengan 0 permintaan untuk kasus kosong dan format salah', async () => {
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchMock);

		for (const id of ['daftar-alamat-kosong', 'masuk-format-salah']) {
			const scenario = getScenario(id);
			let emailFocused = 0;
			const controller = createAuthFlowController({
				mode: 'masuk',
				onFocusEmail: () => {
					emailFocused += 1;
				}
			});
			controller.setEmail(scenario.email ?? '');
			await controller.submitChallenge();

			expect(fetchMock).toHaveBeenCalledTimes(0);
			expect(emailFocused).toBe(1);
			expect(controller.getState().emailError).toBeTruthy();
			controller.dispose();
		}
	});

	it('mengirim tepat 1 POST saat submit ganda selama permintaan tertunda', async () => {
		const pending = deferred<Response>();
		const fetchMock = vi.fn<typeof fetch>(() => pending.promise);
		vi.stubGlobal('fetch', fetchMock);

		const controller = createAuthFlowController({ mode: 'masuk' });
		controller.setEmail('pemilik@example.invalid');

		const first = controller.submitChallenge();
		const second = controller.submitChallenge();
		expect(fetchMock).toHaveBeenCalledTimes(1);

		pending.resolve(jsonResponse(VALID_CHALLENGE, 202));
		await Promise.all([first, second]);

		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(controller.getState().challengeId).toBe(VALID_CHALLENGE.challenge_id);
		expect(controller.getState().busy).toBe(false);
		controller.dispose();
	});

	it('menggunakan ulang Idempotency-Key saat gagal tak pasti dan membuat kunci baru untuk niat baru', async () => {
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchMock);

		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_CHALLENGE, 202));
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_CHALLENGE, 202));

		const controller = createAuthFlowController({ mode: 'masuk' });
		controller.setEmail('pemilik@example.invalid');

		await controller.submitChallenge();
		expect(controller.getState().emailError).not.toContain('Failed to fetch');
		const key1 = (fetchMock.mock.calls[0][1]?.headers as Record<string, string>)['Idempotency-Key'];

		// Retry untuk alamat sama setelah kegagalan jaringan memakai kunci yang sama.
		await controller.submitChallenge();
		const key2 = (fetchMock.mock.calls[1][1]?.headers as Record<string, string>)['Idempotency-Key'];
		expect(key2).toBe(key1);

		// Setelah sukses, kirim ulang eksplisit adalah niat baru -> kunci baru.
		await controller.submitChallenge();
		const key3 = (fetchMock.mock.calls[2][1]?.headers as Record<string, string>)['Idempotency-Key'];
		expect(key3).not.toBe(key2);
		controller.dispose();
	});

	it('membatalkan challenge A saat alamat diubah ke B dan mengabaikan respons A yang terlambat', async () => {
		const pendingA = deferred<Response>();
		const challengeB = {
			challenge_id: '00000000-0000-4000-8000-000000000013',
			expires_at: '2026-12-07T08:26:00+07:00'
		};
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchMock);

		fetchMock.mockReturnValueOnce(pendingA.promise);
		const controller = createAuthFlowController({ mode: 'masuk' });
		controller.setEmail('pemilik@example.invalid');
		const reqA = controller.submitChallenge();

		controller.setEmail('pencatat@example.invalid');
		pendingA.resolve(jsonResponse(VALID_CHALLENGE, 202));
		await reqA;

		expect(controller.getState().challengeId).toBe('');
		expect(controller.getState().busy).toBe(false);

		// Verifikasi tidak boleh berjalan tanpa challenge untuk B.
		controller.setCode('123456');
		await controller.submitVerify();
		expect(fetchMock).toHaveBeenCalledTimes(1);

		// Meminta challenge B berhasil dan challenge B terikat pada B.
		fetchMock.mockResolvedValueOnce(jsonResponse(challengeB, 202));
		await controller.submitChallenge();
		expect(controller.getState().challengeId).toBe(challengeB.challenge_id);
		expect(controller.getState().challengeEmail).toBe('pencatat@example.invalid');

		// Ubah alamat ke C -> challenge B, OTP, dan expiresAt ikut dihapus.
		controller.setCode('654321');
		controller.setEmail('lain@example.invalid');
		expect(controller.getState().challengeId).toBe('');
		expect(controller.getState().code).toBe('');
		expect(controller.getState().expiresAt).toBe('');
		controller.dispose();
	});

	it('membedakan 422 CODE_EXPIRED dari CODE_INVALID dan tidak menavigasi pada payload 200 invalid', async () => {
		const expiredScenario = getScenario('kode-kedaluwarsa');
		const invalidScenario = getScenario('kode-salah');
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchMock);

		let navigatedHome = 0;
		let navigatedLogin = 0;
		let emailFocused = 0;
		let codeFocused = 0;

		const controller = createAuthFlowController({
			mode: 'masuk',
			onNavigateHome: () => {
				navigatedHome += 1;
			},
			onNavigateLogin: () => {
				navigatedLogin += 1;
			},
			onFocusEmail: () => {
				emailFocused += 1;
			},
			onFocusCode: () => {
				codeFocused += 1;
			}
		});

		// Challenge awal.
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_CHALLENGE, 202));
		controller.setEmail('pemilik@example.invalid');
		await controller.submitChallenge();

		// 1) Payload verifikasi 200 berupa HTML tidak boleh memicu navigasi ke /.
		fetchMock.mockResolvedValueOnce(
			new Response('<html><body>Salah</body></html>', {
				status: 200,
				headers: { 'content-type': 'text/html' }
			})
		);
		controller.setCode('123456');
		await controller.submitVerify();
		expect(navigatedHome).toBe(0);
		expect(controller.getState().codeError).toBeTruthy();

		// 2) 422 CODE_INVALID mempertahankan challenge dan memfokuskan kode.
		const beforeCodeFocus = codeFocused;
		fetchMock.mockResolvedValueOnce(
			jsonResponse(invalidScenario.response!.body, invalidScenario.response!.status)
		);
		await controller.submitVerify();
		expect(controller.getState().challengeId).toBe(VALID_CHALLENGE.challenge_id);
		expect(codeFocused).toBe(beforeCodeFocus + 1);
		expect(navigatedLogin).toBe(0);

		// 3) 422 CODE_EXPIRED membersihkan challenge dan OTP, menjaga email untuk minta kode baru.
		const beforeEmailFocus = emailFocused;
		fetchMock.mockResolvedValueOnce(
			jsonResponse(expiredScenario.response!.body, expiredScenario.response!.status)
		);
		await controller.submitVerify();
		expect(controller.getState().challengeId).toBe('');
		expect(controller.getState().code).toBe('');
		expect(controller.getState().email).toBe('pemilik@example.invalid');
		expect(emailFocused).toBe(beforeEmailFocus + 1);
		expect(navigatedHome).toBe(0);
		expect(navigatedLogin).toBe(0);
		controller.dispose();
	});

	it('memastikan GET /session mengonfirmasi cookie sebelum navigasi ke beranda', async () => {
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchMock);
		let navigatedHome = 0;
		let confirmedUserId = '';

		const controller = createAuthFlowController({
			mode: 'masuk',
			onSessionConfirmed: (session) => {
				confirmedUserId = session.userId;
			},
			onNavigateHome: () => {
				navigatedHome += 1;
			}
		});

		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_CHALLENGE, 202));
		controller.setEmail('pemilik@example.invalid');
		await controller.submitChallenge();

		// Cookie ditolak peramban: verify 200 lalu GET /session 401 -> jangan navigasi.
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_SESSION, 200));
		fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'UNAUTHENTICATED' }, 401));
		controller.setCode('123456');
		await controller.submitVerify();
		expect(navigatedHome).toBe(0);
		expect(controller.getState().challengeId).toBe('');
		expect(controller.getState().emailError).toContain('cookie');

		// Ulangi dengan konfirmasi sesi valid -> navigasi ke /.
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_CHALLENGE, 202));
		await controller.submitChallenge();
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_SESSION, 200));
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_SESSION, 200));
		controller.setCode('654321');
		await controller.submitVerify();
		expect(confirmedUserId).toBe(VALID_SESSION.user_id);
		expect(navigatedHome).toBe(1);
		controller.dispose();
	});

	it('menolak sesi GET yang kedaluwarsa dan mengembalikan jalur minta kode baru', async () => {
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchMock);
		let navigatedHome = 0;
		let clearedNotice = '';

		const controller = createAuthFlowController({
			mode: 'masuk',
			onNavigateHome: () => {
				navigatedHome += 1;
			},
			onSessionCleared: (notice) => {
				clearedNotice = notice ?? '';
			}
		});

		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_CHALLENGE, 202));
		controller.setEmail('pemilik@example.invalid');
		await controller.submitChallenge();
		controller.setCode('123456');
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_SESSION, 200));
		fetchMock.mockResolvedValueOnce(
			jsonResponse({ ...VALID_SESSION, expires_at: '2026-12-07T08:15:00+07:00' }, 200)
		);

		await controller.submitVerify();

		expect(navigatedHome).toBe(0);
		expect(clearedNotice).toContain('kedaluwarsa');
		expect(controller.getState().challengeId).toBe('');
		expect(controller.getState().email).toBe('pemilik@example.invalid');
		expect(controller.getState().emailError).toContain('Minta kode baru');
		controller.dispose();
	});

	it('mengabaikan navigasi tertunda ketika komponen sudah dilepas (unmount)', async () => {
		const pendingVerify = deferred<Response>();
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchMock);
		let navigatedHome = 0;

		const controller = createAuthFlowController({
			mode: 'masuk',
			onNavigateHome: () => {
				navigatedHome += 1;
			}
		});
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_CHALLENGE, 202));
		controller.setEmail('pemilik@example.invalid');
		await controller.submitChallenge();

		fetchMock.mockReturnValueOnce(pendingVerify.promise);
		controller.setCode('123456');
		const verifyPromise = controller.submitVerify();

		controller.dispose();
		pendingVerify.resolve(jsonResponse(VALID_SESSION, 200));
		await verifyPromise;
		expect(navigatedHome).toBe(0);
	});
});

describe('Alur keluar eksplisit dan pemulihan logout CORE-04', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('memisahkan buka /keluar dari pencabutan, memakai CSRF asli saat retry, dan menolak retargeting 403', async () => {
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchMock);

		let navigatedLogin = 0;
		let cleared = 0;
		const controller = createLogoutFlowController({
			onSessionCleared: () => {
				cleared += 1;
			},
			onNavigateLogin: () => {
				navigatedLogin += 1;
			}
		});

		// 1 GET membaca sesi -> fase confirm, belum mengirim DELETE.
		fetchMock.mockResolvedValueOnce(jsonResponse(VALID_SESSION, 200));
		await controller.loadActiveSession();
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(fetchMock.mock.calls[0][1]?.method).toBe('GET');
		expect(controller.getState().phase).toBe('confirm');

		// Klik keluar -> DELETE gagal jaringan.
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
		await controller.confirmSignOut();
		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(fetchMock.mock.calls[1][1]?.method).toBe('DELETE');
		expect((fetchMock.mock.calls[1][1]?.headers as Record<string, string>)['X-CSRF-Token']).toBe(
			VALID_SESSION.csrf_token
		);
		expect(controller.getState().phase).toBe('delete_error');
		expect(navigatedLogin).toBe(0);

		// Retry memakai token CSRF asli tanpa GET sesi baru.
		fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'CSRF_INVALID' }, 403));
		await controller.retrySignOut();
		expect(fetchMock).toHaveBeenCalledTimes(3);
		expect(fetchMock.mock.calls[2][1]?.method).toBe('DELETE');
		expect((fetchMock.mock.calls[2][1]?.headers as Record<string, string>)['X-CSRF-Token']).toBe(
			VALID_SESSION.csrf_token
		);
		expect(controller.getState().phase).toBe('session_changed');
		expect(navigatedLogin).toBe(0);

		// Periksa sesi aktif eksplisit -> konfirmasi ulang -> DELETE 401 -> kembali ke /masuk.
		const nextSession = { ...VALID_SESSION, csrf_token: 'csrf-sesi-baru' };
		fetchMock.mockResolvedValueOnce(jsonResponse(nextSession, 200));
		await controller.recheckActiveSession();
		expect(controller.getState().phase).toBe('confirm');

		fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'UNAUTHENTICATED' }, 401));
		await controller.confirmSignOut();
		expect(cleared).toBe(1);
		expect(navigatedLogin).toBe(1);
		controller.dispose();
	});

	it('mengabaikan navigasi keluar setelah unmount', async () => {
		const pendingDelete = deferred<Response>();
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal('fetch', fetchMock);
		let navigatedLogin = 0;

		const controller = createLogoutFlowController({
			onNavigateLogin: () => {
				navigatedLogin += 1;
			}
		});
		controller.applySessionSnapshot({
			userId: VALID_SESSION.user_id,
			expiresAt: VALID_SESSION.expires_at,
			csrfToken: VALID_SESSION.csrf_token
		});

		fetchMock.mockReturnValueOnce(pendingDelete.promise);
		const logoutPromise = controller.confirmSignOut();
		controller.dispose();
		pendingDelete.resolve(new Response(null, { status: 204 }));
		await logoutPromise;
		expect(navigatedLogin).toBe(0);
	});
});
