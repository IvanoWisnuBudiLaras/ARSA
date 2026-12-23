import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  requestChallenge,
  signOut,
  verifyChallenge,
  getSession
} from '@/lib/adapters/auth';
import {
  createAuthFlowController,
  createLogoutFlowController
} from '@/lib/utils/authController';
import {
  generateUuid,
  getActiveNavSection,
  isValidAuthCode,
  isValidDateTime,
  isValidEmail,
  isSessionActive,
  isValidUuid,
  resolveApiBaseUrl
} from '@/lib/utils/auth';
import { createMockFetch, createMockHttpClient } from './http-adapter';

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

describe('Adapter HTTP autentikasi CORE-04 — pengujian eksekusi handler nyata', () => {
  let mockClient: ReturnType<typeof createMockHttpClient>;

  beforeEach(() => {
    mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));
  });

  afterEach(() => {
    mockClient.clearCalls();
    mockClient.clearQueue();
    vi.unstubAllGlobals();
  });

  it('mengeksekusi requestChallenge dengan handler nyata dan memvalidasi payload 202', async () => {
    mockClient.queueResponse({ status: 202, headers: {}, body: VALID_CHALLENGE });

    const result = await requestChallenge('pemilik@example.invalid');
    expect(result).toEqual({
      challengeId: VALID_CHALLENGE.challenge_id,
      expiresAt: VALID_CHALLENGE.expires_at
    });

    const calls = mockClient.getCalls();
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toBe('/v1/auth/challenges');
    expect(calls[0].headers['Idempotency-Key']).toMatch(UUID_RE);
    expect(JSON.parse(calls[0].body!)).toEqual({ email: 'pemilik@example.invalid' });
  });

  it('menolak payload challenge 202 tidak valid (status salah, tipe konten, UUID, kunci ekstra)', async () => {
    const invalidResponses = [
      { status: 200, headers: {}, body: VALID_CHALLENGE },
      { status: 202, headers: { 'content-type': 'text/html' }, body: '<html>fallback</html>' },
      { status: 202, headers: { 'content-type': 'application/json' }, body: '{rusak' },
      { status: 202, headers: {}, body: {} },
      { status: 202, headers: {}, body: { ...VALID_CHALLENGE, challenge_id: 'bukan-uuid' } },
      { status: 202, headers: {}, body: { ...VALID_CHALLENGE, extra: true } }
    ];

    for (const response of invalidResponses) {
      mockClient.queueResponse(response);
      await expect(requestChallenge('pemilik@example.invalid')).rejects.toMatchObject({
        code: 'INVALID_RESPONSE'
      });
      mockClient.clearCalls();
    }
  });

  it('mengeksekusi verifyChallenge dengan handler nyata dan menolak payload 200 tidak valid', async () => {
    const invalidPayloads = [
      { status: 200, headers: { 'content-type': 'text/html' }, body: '<html><body>OK</body></html>' },
      { status: 200, headers: { 'content-type': 'application/json' }, body: '{bukan-json' },
      { status: 200, headers: {}, body: {} },
      { status: 200, headers: {}, body: { user_id: VALID_SESSION.user_id, expires_at: VALID_SESSION.expires_at } },
      { status: 200, headers: {}, body: { ...VALID_SESSION, csrf_token: '   ' } },
      { status: 200, headers: {}, body: { ...VALID_SESSION, csrf_token: 't'.repeat(2001) } },
      { status: 200, headers: {}, body: { ...VALID_SESSION, user_id: 'tidak-valid' } },
      { status: 200, headers: {}, body: { ...VALID_SESSION, expires_at: '2026-02-31T00:00:00Z' } },
      { status: 200, headers: {}, body: { ...VALID_SESSION, asing: 1 } }
    ];

    for (const response of invalidPayloads) {
      mockClient.queueResponse(response);
      await expect(verifyChallenge(VALID_CHALLENGE.challenge_id, '123456')).rejects.toMatchObject({
        code: 'INVALID_RESPONSE'
      });
      mockClient.clearCalls();
    }

    mockClient.queueResponse({ status: 200, headers: {}, body: VALID_SESSION });
    expect(await verifyChallenge(VALID_CHALLENGE.challenge_id, '123456')).toEqual({
      userId: VALID_SESSION.user_id,
      expiresAt: VALID_SESSION.expires_at,
      csrfToken: VALID_SESSION.csrf_token
    });
  });

  it('mengeksekusi getSession dengan handler nyata', async () => {
    mockClient.queueResponse({ status: 401, headers: {}, body: { code: 'UNAUTHENTICATED' } });
    expect(await getSession()).toBeNull();

    mockClient.queueResponse({ status: 200, headers: {}, body: VALID_SESSION });
    expect(await getSession()).toEqual({
      userId: VALID_SESSION.user_id,
      expiresAt: VALID_SESSION.expires_at,
      csrfToken: VALID_SESSION.csrf_token
    });
  });

  it('mengeksekusi signOut dengan handler nyata', async () => {
    mockClient.queueResponse({ status: 204, headers: {}, body: null });
    expect(await signOut('csrf-token-valid')).toBe('revoked');

    mockClient.queueResponse({ status: 401, headers: {}, body: { code: 'UNAUTHENTICATED' } });
    expect(await signOut('csrf-token-valid')).toBe('already_expired');

    mockClient.queueResponse({ status: 200, headers: { 'content-type': 'text/html' }, body: '<html>ok</html>' });
    await expect(signOut('csrf-token-valid')).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });

    mockClient.queueResponse({
      status: 503,
      headers: {},
      body: { code: 'SERVICE_UNAVAILABLE', message: 'internal db error', request_id: VALID_SESSION.user_id }
    });
    await expect(signOut('csrf-token-valid')).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE'
    });
  });

  it('menormalkan error jaringan, Retry-After, dan menyembunyikan body.message mentah', async () => {
    mockClient.queueError(new TypeError('Failed to fetch'));
    await expect(requestChallenge('pemilik@example.invalid')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: expect.not.stringContaining('Failed to fetch')
    });

    mockClient.queueResponse({
      status: 500,
      headers: {},
      body: { code: 'UNKNOWN_INTERNAL', message: 'SQLSTATE 42P01 secret table', request_id: VALID_SESSION.user_id }
    });
    await expect(requestChallenge('pemilik@example.invalid')).rejects.toMatchObject({
      code: 'UNKNOWN_INTERNAL',
      message: expect.not.stringContaining('SQLSTATE')
    });

    mockClient.queueResponse({
      status: 429,
      headers: { 'retry-after': '30' },
      body: { code: 'RATE_LIMITED', message: 'too fast', request_id: VALID_SESSION.user_id }
    });
    await expect(requestChallenge('pemilik@example.invalid')).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      message: expect.stringContaining('30 detik')
    });
  });

  it('membatalkan permintaan saat signal abort dipicu', async () => {
    const controller = new AbortController();
    const promise = requestChallenge('pemilik@example.invalid', { signal: controller.signal });
    controller.abort();
    await expect(promise).rejects.toMatchObject({ code: 'ABORTED' });
  });

  it('menggunakan Idempotency-Key yang disediakan caller', async () => {
    const customKey = '00000000-0000-4000-8000-000000000099';
    mockClient.queueResponse({ status: 202, headers: {}, body: VALID_CHALLENGE });
    await requestChallenge('pemilik@example.invalid', { idempotencyKey: customKey });
    const calls = mockClient.getCalls();
    expect(calls[0].headers['Idempotency-Key']).toBe(customKey);
  });
});

describe('Alur formulir autentikasi CORE-04 (UI-01..UI-05) — eksekusi handler nyata', () => {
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
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    for (const id of ['daftar-alamat-kosong', 'masuk-format-salah']) {
      const scenario = getScenario(id);
      let emailFocused = 0;
      const controller = createAuthFlowController({
        mode: 'masuk',
        requestChallenge,
        onFocusEmail: () => {
          emailFocused += 1;
        }
      });
      controller.setEmail(scenario.email ?? '');
      await controller.submitChallenge();

      expect(mockClient.getCalls()).toHaveLength(0);
      expect(emailFocused).toBe(1);
      expect(controller.getState().emailError).toBeTruthy();
      controller.dispose();
    }
  });

  it('mengirim tepat 1 POST saat submit ganda selama permintaan tertunda', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    const pending = deferred<Response>();

    mockClient.queueDeferredResponse(pending);

    const controller = createAuthFlowController({
      mode: 'masuk',
      requestChallenge,
    });
    controller.setEmail('pemilik@example.invalid');

    const first = controller.submitChallenge();
    const second = controller.submitChallenge();
    expect(mockClient.getCalls()).toHaveLength(1);

    pending.resolve(new Response(JSON.stringify(VALID_CHALLENGE), { status: 202, headers: { 'content-type': 'application/json' } }));
    await Promise.all([first, second]);

    expect(mockClient.getCalls()).toHaveLength(1);
    expect(controller.getState().challengeId).toBe(VALID_CHALLENGE.challenge_id);
    expect(controller.getState().busy).toBe(false);
    controller.dispose();
  });

  it('menggunakan ulang Idempotency-Key saat gagal tak pasti dan membuat kunci baru untuk niat baru', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    mockClient.queueError(new TypeError('Failed to fetch'));
    mockClient.queueResponse({ status: 202, headers: {}, body: VALID_CHALLENGE });
    mockClient.queueResponse({ status: 202, headers: {}, body: VALID_CHALLENGE });

    const controller = createAuthFlowController({
      mode: 'masuk',
      requestChallenge,
    });
    controller.setEmail('pemilik@example.invalid');

    await controller.submitChallenge();
    expect(controller.getState().emailError).not.toContain('Failed to fetch');
    const key1 = mockClient.getCalls()[0].headers['Idempotency-Key'];

    await controller.submitChallenge();
    const key2 = mockClient.getCalls()[1].headers['Idempotency-Key'];
    expect(key2).toBe(key1);

    await controller.submitChallenge();
    const key3 = mockClient.getCalls()[2].headers['Idempotency-Key'];
    expect(key3).not.toBe(key2);
    controller.dispose();
  });

  it('mempertahankan Idempotency-Key saat challenge gagal 5xx (SERVICE_UNAVAILABLE dan INTERNAL_ERROR) dan menggantinya saat payload berubah', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    mockClient.queueResponse({
      status: 503,
      headers: {},
      body: { code: 'SERVICE_UNAVAILABLE', message: 'unavailable' },
    });
    mockClient.queueResponse({
      status: 500,
      headers: {},
      body: { code: 'INTERNAL_ERROR', message: 'internal error' },
    });
    mockClient.queueResponse({
      status: 503,
      headers: {},
      body: { code: 'SERVICE_UNAVAILABLE', message: 'unavailable' },
    });

    const controller = createAuthFlowController({
      mode: 'masuk',
      requestChallenge,
    });
    controller.setEmail('pemilik@example.invalid');

    await controller.submitChallenge();
    const key1 = mockClient.getCalls()[0].headers['Idempotency-Key'];

    await controller.submitChallenge();
    const key2 = mockClient.getCalls()[1].headers['Idempotency-Key'];
    expect(key2).toBe(key1);

    controller.setEmail('pencatat@example.invalid');
    await controller.submitChallenge();
    const key3 = mockClient.getCalls()[2].headers['Idempotency-Key'];
    expect(key3).not.toBe(key2);
    controller.dispose();
  });

  it('mempertahankan Idempotency-Key saat verify gagal 5xx (SERVICE_UNAVAILABLE dan INTERNAL_ERROR) dan menggantinya saat kode berubah', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    mockClient.queueResponse({
      status: 202,
      headers: {},
      body: VALID_CHALLENGE,
    });
    mockClient.queueResponse({
      status: 503,
      headers: {},
      body: { code: 'SERVICE_UNAVAILABLE', message: 'unavailable' },
    });
    mockClient.queueResponse({
      status: 500,
      headers: {},
      body: { code: 'INTERNAL_ERROR', message: 'internal error' },
    });
    mockClient.queueResponse({
      status: 503,
      headers: {},
      body: { code: 'SERVICE_UNAVAILABLE', message: 'unavailable' },
    });

    const controller = createAuthFlowController({
      mode: 'masuk',
      requestChallenge,
      verifyChallenge,
    });
    controller.setEmail('pemilik@example.invalid');
    await controller.submitChallenge();
    controller.setCode('123456');

    await controller.submitVerify();
    const key1 = mockClient.getCalls()[1].headers['Idempotency-Key'];

    await controller.submitVerify();
    const key2 = mockClient.getCalls()[2].headers['Idempotency-Key'];
    expect(key2).toBe(key1);

    controller.setCode('654321');
    await controller.submitVerify();
    const key3 = mockClient.getCalls()[3].headers['Idempotency-Key'];
    expect(key3).not.toBe(key2);
    controller.dispose();
  });

  it('membatalkan challenge A saat alamat diubah ke B dan mengabaikan respons A yang terlambat', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    const pendingA = deferred<Response>();
    const challengeB = {
      challenge_id: '00000000-0000-4000-8000-000000000013',
      expires_at: '2026-12-07T08:26:00+07:00'
    };
    mockClient.queueDeferredResponse(pendingA);

    const controller = createAuthFlowController({
      mode: 'masuk',
      requestChallenge,
    });
    controller.setEmail('pemilik@example.invalid');
    const reqA = controller.submitChallenge();

    controller.setEmail('pencatat@example.invalid');
    pendingA.resolve(new Response(JSON.stringify(VALID_CHALLENGE), { status: 202, headers: { 'content-type': 'application/json' } }));
    await reqA;

    expect(controller.getState().challengeId).toBe('');
    expect(controller.getState().busy).toBe(false);

    controller.setCode('123456');
    await controller.submitVerify();
    expect(mockClient.getCalls()).toHaveLength(1);

    mockClient.queueResponse({ status: 202, headers: {}, body: challengeB });
    await controller.submitChallenge();
    expect(controller.getState().challengeId).toBe(challengeB.challenge_id);
    expect(controller.getState().challengeEmail).toBe('pencatat@example.invalid');

    controller.setCode('654321');
    controller.setEmail('lain@example.invalid');
    expect(controller.getState().challengeId).toBe('');
    expect(controller.getState().code).toBe('');
    expect(controller.getState().expiresAt).toBe('');
    controller.dispose();
  });

  it('membedakan 422 CODE_EXPIRED dari CODE_INVALID dan tidak menavigasi pada payload 200 invalid', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    const expiredScenario = getScenario('kode-kedaluwarsa');
    const invalidScenario = getScenario('kode-salah');

    let navigatedHome = 0;
    let navigatedLogin = 0;
    let emailFocused = 0;
    let codeFocused = 0;

    const controller = createAuthFlowController({
      mode: 'masuk',
      requestChallenge,
      verifyChallenge,
      getSession,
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

    mockClient.queueResponse({ status: 202, headers: {}, body: VALID_CHALLENGE });
    controller.setEmail('pemilik@example.invalid');
    await controller.submitChallenge();

    mockClient.queueResponse({
      status: 200,
      headers: { 'content-type': 'text/html' },
      body: '<html><body>Salah</body></html>'
    });
    controller.setCode('123456');
    await controller.submitVerify();
    expect(navigatedHome).toBe(0);
    expect(controller.getState().codeError).toBeTruthy();

    const beforeCodeFocus = codeFocused;
    mockClient.queueResponse({
      status: invalidScenario.response!.status,
      headers: {},
      body: invalidScenario.response!.body
    });
    await controller.submitVerify();
    expect(controller.getState().challengeId).toBe(VALID_CHALLENGE.challenge_id);
    expect(codeFocused).toBe(beforeCodeFocus + 1);
    expect(navigatedLogin).toBe(0);

    const beforeEmailFocus = emailFocused;
    mockClient.queueResponse({
      status: expiredScenario.response!.status,
      headers: {},
      body: expiredScenario.response!.body
    });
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
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    let navigatedHome = 0;
    let confirmedUserId = '';

    const controller = createAuthFlowController({
      mode: 'masuk',
      requestChallenge,
      verifyChallenge,
      getSession,
      onSessionConfirmed: (session) => {
        confirmedUserId = session.userId;
      },
      onNavigateHome: () => {
        navigatedHome += 1;
      }
    });

    mockClient.queueResponse({ status: 202, headers: {}, body: VALID_CHALLENGE });
    controller.setEmail('pemilik@example.invalid');
    await controller.submitChallenge();

    mockClient.queueResponse({ status: 200, headers: {}, body: VALID_SESSION });
    mockClient.queueResponse({ status: 401, headers: {}, body: { code: 'UNAUTHENTICATED' } });
    controller.setCode('123456');
    await controller.submitVerify();
    expect(navigatedHome).toBe(0);
    expect(controller.getState().challengeId).toBe('');
    expect(controller.getState().emailError).toContain('cookie');

    mockClient.queueResponse({ status: 202, headers: {}, body: VALID_CHALLENGE });
    await controller.submitChallenge();
    mockClient.queueResponse({ status: 200, headers: {}, body: VALID_SESSION });
    mockClient.queueResponse({ status: 200, headers: {}, body: VALID_SESSION });
    controller.setCode('654321');
    await controller.submitVerify();
    expect(confirmedUserId).toBe(VALID_SESSION.user_id);
    expect(navigatedHome).toBe(1);
    controller.dispose();
  });

  it('menolak sesi GET yang kedaluwarsa dan mengembalikan jalur minta kode baru', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    let navigatedHome = 0;
    let clearedNotice = '';

    const controller = createAuthFlowController({
      mode: 'masuk',
      requestChallenge,
      verifyChallenge,
      getSession,
      onNavigateHome: () => {
        navigatedHome += 1;
      },
      onSessionCleared: (notice) => {
        clearedNotice = notice ?? '';
      }
    });

    mockClient.queueResponse({ status: 202, headers: {}, body: VALID_CHALLENGE });
    controller.setEmail('pemilik@example.invalid');
    await controller.submitChallenge();
    controller.setCode('123456');
    mockClient.queueResponse({ status: 200, headers: {}, body: VALID_SESSION });
    mockClient.queueResponse({
      status: 200,
      headers: {},
      body: { ...VALID_SESSION, expires_at: '2026-12-07T08:15:00+07:00' }
    });

    await controller.submitVerify();

    expect(navigatedHome).toBe(0);
    expect(clearedNotice).toContain('kedaluwarsa');
    expect(controller.getState().challengeId).toBe('');
    expect(controller.getState().email).toBe('pemilik@example.invalid');
    expect(controller.getState().emailError).toContain('Minta kode baru');
    controller.dispose();
  });

  it('mengabaikan navigasi tertunda ketika komponen sudah dilepas (unmount)', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    const pendingVerify = deferred<Response>();
    mockClient.queueResponse = vi.fn().mockImplementation(() => pendingVerify.promise);

    let navigatedHome = 0;

    const controller = createAuthFlowController({
      mode: 'masuk',
      requestChallenge,
      verifyChallenge,
      getSession,
      onNavigateHome: () => {
        navigatedHome += 1;
      }
    });
    mockClient.queueResponse({ status: 202, headers: {}, body: VALID_CHALLENGE });
    controller.setEmail('pemilik@example.invalid');
    await controller.submitChallenge();

    controller.setCode('123456');
    const verifyPromise = controller.submitVerify();

    controller.dispose();
    pendingVerify.resolve(new Response(JSON.stringify(VALID_SESSION), { status: 200, headers: { 'content-type': 'application/json' } }));
    await verifyPromise;
    expect(navigatedHome).toBe(0);
  });
});

describe('Alur keluar eksplisit dan pemulihan logout CORE-04 — eksekusi handler nyata', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(scenarioFixture.fixedClock));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('memisahkan buka /keluar dari pencabutan, memakai CSRF asli saat retry, dan menolak retargeting 403', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    let navigatedLogin = 0;
    let cleared = 0;
    const controller = createLogoutFlowController({
      getSession,
      signOut,
      onSessionCleared: () => {
        cleared += 1;
      },
      onNavigateLogin: () => {
        navigatedLogin += 1;
      }
    });

    mockClient.queueResponse({ status: 200, headers: {}, body: VALID_SESSION });
    await controller.loadActiveSession();
    expect(mockClient.getCalls()).toHaveLength(1);
    expect(mockClient.getCalls()[0].method).toBe('GET');
    expect(controller.getState().phase).toBe('confirm');

    mockClient.queueError(new TypeError('Failed to fetch'));
    await controller.confirmSignOut();
    expect(mockClient.getCalls()).toHaveLength(2);
    expect(mockClient.getCalls()[1].method).toBe('DELETE');
    expect(mockClient.getCalls()[1].headers['X-CSRF-Token']).toBe(VALID_SESSION.csrf_token);
    expect(controller.getState().phase).toBe('delete_error');
    expect(navigatedLogin).toBe(0);

    mockClient.queueResponse({ status: 403, headers: {}, body: { code: 'CSRF_INVALID' } });
    await controller.retrySignOut();
    expect(mockClient.getCalls()).toHaveLength(3);
    expect(mockClient.getCalls()[2].method).toBe('DELETE');
    expect(mockClient.getCalls()[2].headers['X-CSRF-Token']).toBe(VALID_SESSION.csrf_token);
    expect(controller.getState().phase).toBe('session_changed');
    expect(navigatedLogin).toBe(0);

    const nextSession = { ...VALID_SESSION, csrf_token: 'csrf-sesi-baru' };
    mockClient.queueResponse({ status: 200, headers: {}, body: nextSession });
    await controller.recheckActiveSession();
    expect(controller.getState().phase).toBe('confirm');

    mockClient.queueResponse({ status: 401, headers: {}, body: { code: 'UNAUTHENTICATED' } });
    await controller.confirmSignOut();
    expect(cleared).toBe(1);
    expect(navigatedLogin).toBe(1);
    controller.dispose();
  });

  it('memperlakukan sesi kedaluwarsa hasil pemulihan sama seperti sesi bersih, tanpa DELETE', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    let navigatedLogin = 0;
    let cleared = 0;
    const controller = createLogoutFlowController({
      getSession,
      signOut,
      onSessionCleared: () => {
        cleared += 1;
      },
      onNavigateLogin: () => {
        navigatedLogin += 1;
      }
    });

    mockClient.queueError(new TypeError('Failed to fetch'));
    await controller.loadActiveSession();
    expect(controller.getState().phase).toBe('get_error');

    mockClient.queueResponse({
      status: 200,
      headers: {},
      body: {
        user_id: VALID_SESSION.user_id,
        expires_at: '2020-01-01T00:00:00Z',
        csrf_token: VALID_SESSION.csrf_token
      }
    });
    await controller.recheckActiveSession();
    expect(controller.getState().phase).toBe('done');
    expect(cleared).toBe(1);
    expect(navigatedLogin).toBe(1);
    expect(mockClient.getCalls().map((call) => call.method)).toEqual(['GET', 'GET']);

    controller.dispose();
  });

  it('mengabaikan navigasi keluar setelah unmount', async () => {
    const mockClient = createMockHttpClient();
    vi.stubGlobal('fetch', createMockFetch(mockClient));

    const pendingDelete = deferred<Response>();
    mockClient.queueResponse = vi.fn().mockImplementation(() => pendingDelete.promise);

    let navigatedLogin = 0;

    const controller = createLogoutFlowController({
      signOut,
      onNavigateLogin: () => {
        navigatedLogin += 1;
      }
    });
    controller.applySessionSnapshot({
      userId: VALID_SESSION.user_id,
      expiresAt: VALID_SESSION.expires_at,
      csrfToken: VALID_SESSION.csrf_token
    });

    const logoutPromise = controller.confirmSignOut();
    controller.dispose();
    pendingDelete.resolve(new Response(null, { status: 204 }));
    await logoutPromise;
    expect(navigatedLogin).toBe(0);
  });
});