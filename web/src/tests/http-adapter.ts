import { vi } from 'vitest';

export interface MockHttpResponse<T = unknown> {
  status: number;
  // Partial: item array di test bisa punya/ tidak punya header tertentu (mis. content-type),
  // dan inferensi TypeScript menandai key yang tidak ada sebagai `?: undefined`.
  headers: Partial<Record<string, string>>;
  body: T;
}

interface MockHttpCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}

export function createMockHttpClient() {
  const calls: MockHttpCall[] = [];
  const responseQueue: (() => Promise<Response>)[] = [];

  // Headers Partial (key bisa ketiadaan) → saring undefined agar cocok dengan HeadersInit.
  function toHeaders(headers: Partial<Record<string, string>>): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(headers)) {
      if (value !== undefined) out[key] = value;
    }
    return out;
  }

  function makeResponse<T>(response: MockHttpResponse<T>): Response {
    const { status, headers, body } = response;
    const finalHeaders = toHeaders(headers);
    if (status === 204) {
      return new Response(null, { status, headers: finalHeaders });
    }
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json', ...finalHeaders }
    });
  }

  const client = {
    async request(url: string, init: RequestInit = {}): Promise<Response> {
      const signal = init.signal as AbortSignal | undefined;

      const call: MockHttpCall = {
        url,
        method: init.method ?? 'GET',
        headers: init.headers as Record<string, string> ?? {},
        body: init.body as string | undefined,
        signal
      };
      calls.push(call);

      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      const responder =
        responseQueue.shift() ??
        (() =>
          Promise.resolve(
            makeResponse({ status: 404, headers: {}, body: { code: 'NOT_FOUND' } })
          )
        );
      let responsePromise: Promise<Response> = responder();

      if (signal) {
        responsePromise = new Promise((resolve, reject) => {
          const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
          signal.addEventListener('abort', onAbort, { once: true });
          responsePromise.then(
            (r) => {
              signal.removeEventListener('abort', onAbort);
              resolve(r);
            },
            (e) => {
              signal.removeEventListener('abort', onAbort);
              reject(e);
            }
          );
        });
      }

      return responsePromise;
    },

    // Body default unknown: menerima payload apa pun, tanpa inferensi generic yang rapuh.
    queueResponse(response: MockHttpResponse) {
      // Aman timer palsu: tanpa setTimeout, agar respons biasa tetap resolve saat vi.useFakeTimers().
      responseQueue.push(() => Promise.resolve().then(() => makeResponse(response)));
    },

    queueDeferredResponse(deferred: {
      promise: Promise<Response>;
      resolve: (value: Response) => void;
      reject: (reason?: unknown) => void;
    }) {
      responseQueue.push(() => deferred.promise);
    },

    queueError(error: Error) {
      responseQueue.push(() => Promise.reject(error));
    },

    getCalls(): MockHttpCall[] {
      return [...calls];
    },

    clearCalls() {
      calls.length = 0;
    },

    clearQueue() {
      responseQueue.length = 0;
    }
  };

  return client;
}

export function createMockFetch(mockClient: ReturnType<typeof createMockHttpClient>) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    mockClient.request(String(input), init ?? {})
  );
}
