import {
	getSession,
	isUncertainAuthError,
	normalizeAuthError,
	requestChallenge,
	signOut,
	verifyChallenge
} from '@/lib/adapters/auth';
import type {
	AuthChallenge,
	AuthIdempotentRequestOptions,
	AuthMode,
	AuthRequestOptions,
	AuthSession,
	SignOutResult
} from '@/lib/contracts/auth';
import {
	generateUuid,
	isSessionActive,
	isValidAuthCode,
	isValidEmail
} from '@/lib/utils/auth';

export interface AuthFlowState {
	mode: AuthMode;
	email: string;
	code: string;
	challengeId: string;
	challengeEmail: string;
	expiresAt: string;
	emailError: string;
	codeError: string;
	status: string;
	busy: boolean;
	busyAction: 'challenge' | 'verify' | 'confirm' | null;
	pendingConfirmSession: AuthSession | null;
}

export interface AuthFlowDeps {
	mode: AuthMode;
	initialStatus?: string;
	requestChallenge?: (
		email: string,
		options?: AuthIdempotentRequestOptions
	) => Promise<AuthChallenge>;
	verifyChallenge?: (
		challengeId: string,
		code: string,
		options?: AuthIdempotentRequestOptions
	) => Promise<AuthSession>;
	getSession?: (options?: AuthRequestOptions) => Promise<AuthSession | null>;
	createIdempotencyKey?: () => string;
	onStateChange?: (state: AuthFlowState) => void;
	onClearNotice?: () => void;
	onSessionConfirmed?: (session: AuthSession) => void;
	onSessionCleared?: (notice?: string) => void;
	onNavigateHome?: () => void;
	onNavigateLogin?: () => void;
	onFocusEmail?: () => void;
	onFocusCode?: () => void;
	now?: () => Date;
}

export function createAuthFlowController(deps: AuthFlowDeps) {
	const doRequestChallenge = deps.requestChallenge ?? requestChallenge;
	const doVerifyChallenge = deps.verifyChallenge ?? verifyChallenge;
	const doGetSession = deps.getSession ?? getSession;
	const createKey = deps.createIdempotencyKey ?? generateUuid;
	const getNow = deps.now ?? (() => new Date());

	let disposed = false;
	let inFlight = false;
	let opVersion = 0;
	let activeAbort: AbortController | null = null;
	let inFlightChallengeEmail = '';
	let pendingChallengeKey: { email: string; key: string } | null = null;
	let pendingVerifyKey: { challengeId: string; code: string; key: string } | null = null;

	const state: AuthFlowState = {
		mode: deps.mode,
		email: '',
		code: '',
		challengeId: '',
		challengeEmail: '',
		expiresAt: '',
		emailError: '',
		codeError: '',
		status: deps.initialStatus ?? '',
		busy: false,
		busyAction: null,
		pendingConfirmSession: null
	};

	function notify() {
		if (!disposed) deps.onStateChange?.({ ...state });
	}

	function cancelInFlight() {
		opVersion += 1;
		const controller = activeAbort;
		activeAbort = null;
		inFlight = false;
		inFlightChallengeEmail = '';
		state.busy = false;
		state.busyAction = null;
		controller?.abort();
	}

	function clearChallengeState() {
		state.challengeId = '';
		state.challengeEmail = '';
		state.expiresAt = '';
		state.code = '';
		state.codeError = '';
		state.pendingConfirmSession = null;
		pendingVerifyKey = null;
	}

	function setEmail(nextEmail: string) {
		if (disposed) return;
		deps.onClearNotice?.();
		state.email = nextEmail;
		const trimmed = nextEmail.trim();

		const challengeMismatch = Boolean(state.challengeId) && state.challengeEmail !== trimmed;
		const pendingMismatch =
			Boolean(inFlightChallengeEmail) && inFlightChallengeEmail !== trimmed;
		const confirmMismatch =
			Boolean(state.pendingConfirmSession) && state.challengeEmail !== trimmed;

		if (challengeMismatch || pendingMismatch || confirmMismatch) {
			cancelInFlight();
			clearChallengeState();
			state.status = '';
			pendingChallengeKey = null;
		} else if (pendingChallengeKey && pendingChallengeKey.email !== trimmed) {
			pendingChallengeKey = null;
		}

		state.emailError = '';
		notify();
	}

	function setCode(nextCode: string) {
		if (disposed) return;
		state.code = nextCode;
		if (pendingVerifyKey && pendingVerifyKey.code !== nextCode.trim()) {
			pendingVerifyKey = null;
		}
		state.codeError = '';
		notify();
	}

	function changeEmail() {
		if (disposed) return;
		deps.onClearNotice?.();
		cancelInFlight();
		clearChallengeState();
		pendingChallengeKey = null;
		state.emailError = '';
		state.status = '';
		notify();
		deps.onFocusEmail?.();
	}

	async function runSessionConfirmation(
		expectedSession: AuthSession,
		myVersion: number,
		signal: AbortSignal
	): Promise<void> {
		try {
			const confirmed = await doGetSession({ signal });
			if (disposed || myVersion !== opVersion) return;

			const isExpired = Boolean(confirmed && !isSessionActive(confirmed.expiresAt, getNow()));
			if (!confirmed || confirmed.userId !== expectedSession.userId || isExpired) {
				clearChallengeState();
				pendingChallengeKey = null;
				const notice = isExpired
					? 'Sesi hasil verifikasi sudah kedaluwarsa. Minta kode baru untuk melanjutkan.'
					: undefined;
				deps.onSessionCleared?.(notice);
				state.status = '';
				state.emailError = notice ??
					'Sesi belum dapat dipastikan di peramban ini. Periksa izin cookie lalu minta kode baru.';
				notify();
				deps.onFocusEmail?.();
				return;
			}

			state.pendingConfirmSession = null;
			deps.onSessionConfirmed?.(confirmed);
			deps.onNavigateHome?.();
		} catch (error) {
			if (disposed || myVersion !== opVersion) return;
			const apiError = normalizeAuthError(error, 'session');
			if (apiError.code === 'ABORTED') return;

			state.pendingConfirmSession = expectedSession;
			state.status = '';
			state.codeError =
				'Kode sudah diperiksa, tetapi sesi belum dapat dipastikan karena gangguan sambungan. Coba periksa ulang sesi.';
			notify();
		}
	}

	async function submitChallenge(): Promise<void> {
		if (disposed || inFlight) return;
		deps.onClearNotice?.();

		const normalized = state.email.trim();
		if (!isValidEmail(normalized)) {
			state.emailError = 'Masukkan alamat email yang lengkap.';
			notify();
			deps.onFocusEmail?.();
			return;
		}

		let key: string;
		if (pendingChallengeKey && pendingChallengeKey.email === normalized) {
			key = pendingChallengeKey.key;
		} else {
			try {
				key = createKey();
			} catch (error) {
				const apiError = normalizeAuthError(error, 'challenge');
				state.emailError = apiError.message;
				notify();
				deps.onFocusEmail?.();
				return;
			}
			pendingChallengeKey = { email: normalized, key };
		}

		clearChallengeState();
		state.emailError = '';
		state.status = '';

		const controller = new AbortController();
		activeAbort = controller;
		inFlight = true;
		inFlightChallengeEmail = normalized;
		const myVersion = ++opVersion;
		state.busy = true;
		state.busyAction = 'challenge';
		notify();

		try {
			const challenge = await doRequestChallenge(normalized, {
				idempotencyKey: key,
				signal: controller.signal
			});
			if (disposed || myVersion !== opVersion) return;

			pendingChallengeKey = null;
			state.challengeId = challenge.challengeId;
			state.challengeEmail = normalized;
			state.expiresAt = challenge.expiresAt;
			state.code = '';
			state.status =
				'Jika alamat dapat digunakan, kode masuk sudah dikirim. Periksa kotak masuk atau folder spam.';
			notify();
			deps.onFocusCode?.();
		} catch (error) {
			if (disposed || myVersion !== opVersion) return;
			const apiError = normalizeAuthError(error, 'challenge');
			if (apiError.code === 'ABORTED') return;
			if (!isUncertainAuthError(apiError.code, apiError.status)) {
				pendingChallengeKey = null;
			}
			state.emailError = apiError.message;
			notify();
			deps.onFocusEmail?.();
		} finally {
			if (!disposed && myVersion === opVersion) {
				activeAbort = null;
				inFlight = false;
				inFlightChallengeEmail = '';
				state.busy = false;
				state.busyAction = null;
				notify();
			}
		}
	}

	async function retryConfirmSession(): Promise<void> {
		if (disposed || inFlight || !state.pendingConfirmSession) return;
		const expected = state.pendingConfirmSession;

		const controller = new AbortController();
		activeAbort = controller;
		inFlight = true;
		const myVersion = ++opVersion;
		state.busy = true;
		state.busyAction = 'confirm';
		state.codeError = '';
		state.emailError = '';
		state.status = '';
		notify();

		try {
			await runSessionConfirmation(expected, myVersion, controller.signal);
		} finally {
			if (!disposed && myVersion === opVersion) {
				activeAbort = null;
				inFlight = false;
				state.busy = false;
				state.busyAction = null;
				notify();
			}
		}
	}

	async function submitVerify(): Promise<void> {
		if (disposed || inFlight) return;
		if (state.pendingConfirmSession) {
			await retryConfirmSession();
			return;
		}
		deps.onClearNotice?.();

		const normalizedEmail = state.email.trim();
		if (!state.challengeId || state.challengeEmail !== normalizedEmail) {
			clearChallengeState();
			state.status = '';
			state.emailError = 'Minta kode baru untuk alamat email ini terlebih dahulu.';
			notify();
			deps.onFocusEmail?.();
			return;
		}

		const normalizedCode = state.code.trim();
		if (!isValidAuthCode(normalizedCode)) {
			state.codeError = 'Masukkan kode sekali pakai.';
			notify();
			deps.onFocusCode?.();
			return;
		}

		let key: string;
		if (
			pendingVerifyKey &&
			pendingVerifyKey.challengeId === state.challengeId &&
			pendingVerifyKey.code === normalizedCode
		) {
			key = pendingVerifyKey.key;
		} else {
			try {
				key = createKey();
			} catch (error) {
				const apiError = normalizeAuthError(error, 'verify');
				state.codeError = apiError.message;
				notify();
				deps.onFocusCode?.();
				return;
			}
			pendingVerifyKey = {
				challengeId: state.challengeId,
				code: normalizedCode,
				key
			};
		}

		const targetChallengeId = state.challengeId;
		const controller = new AbortController();
		activeAbort = controller;
		inFlight = true;
		const myVersion = ++opVersion;
		state.busy = true;
		state.busyAction = 'verify';
		state.codeError = '';
		state.emailError = '';
		state.status = '';
		notify();

		try {
			const session = await doVerifyChallenge(targetChallengeId, normalizedCode, {
				idempotencyKey: key,
				signal: controller.signal
			});
			if (disposed || myVersion !== opVersion) return;

			pendingVerifyKey = null;
			await runSessionConfirmation(session, myVersion, controller.signal);
		} catch (error) {
			if (disposed || myVersion !== opVersion) return;
			const apiError = normalizeAuthError(error, 'verify');
			if (apiError.code === 'ABORTED') return;
			if (!isUncertainAuthError(apiError.code, apiError.status)) {
				pendingVerifyKey = null;
			}

			if (apiError.code === 'CODE_EXPIRED') {
				clearChallengeState();
				pendingChallengeKey = null;
				state.status = '';
				state.emailError = apiError.message;
				notify();
				deps.onFocusEmail?.();
			} else if (apiError.code === 'UNAUTHENTICATED' || apiError.code === 'HTTP_401') {
				const expiredMessage = 'Sesi berakhir. Masuk kembali dengan alamat email Anda.';
				clearChallengeState();
				pendingChallengeKey = null;
				deps.onSessionCleared?.(expiredMessage);
				state.status = expiredMessage;
				notify();
				if (state.mode !== 'masuk') {
					deps.onNavigateLogin?.();
				} else {
					deps.onFocusEmail?.();
				}
			} else {
				state.codeError = apiError.message;
				notify();
				deps.onFocusCode?.();
			}
		} finally {
			if (!disposed && myVersion === opVersion) {
				activeAbort = null;
				inFlight = false;
				state.busy = false;
				state.busyAction = null;
				notify();
			}
		}
	}

	function dispose() {
		disposed = true;
		cancelInFlight();
	}

	return {
		getState: (): AuthFlowState => ({ ...state }),
		setEmail,
		setCode,
		changeEmail,
		submitChallenge,
		submitVerify,
		retryConfirmSession,
		dispose
	};
}

export type LogoutPhase =
	| 'loading'
	| 'confirm'
	| 'signing_out'
	| 'get_error'
	| 'delete_error'
	| 'session_changed'
	| 'done';

export interface LogoutFlowState {
	phase: LogoutPhase;
	targetSession: AuthSession | null;
	error: string;
}

export interface LogoutFlowDeps {
	getSession?: (options?: AuthRequestOptions) => Promise<AuthSession | null>;
	signOut?: (csrfToken: string, options?: AuthRequestOptions) => Promise<SignOutResult>;
	onStateChange?: (state: LogoutFlowState) => void;
	onSessionLoaded?: (session: AuthSession) => void;
	onSessionCleared?: (notice?: string) => void;
	onNavigateLogin?: () => void;
}

export function createLogoutFlowController(deps: LogoutFlowDeps) {
	const doGetSession = deps.getSession ?? getSession;
	const doSignOut = deps.signOut ?? signOut;

	let disposed = false;
	let inFlight = false;
	let opVersion = 0;
	let activeAbort: AbortController | null = null;

	const state: LogoutFlowState = {
		phase: 'loading',
		targetSession: null,
		error: ''
	};

	function notify() {
		if (!disposed) deps.onStateChange?.({ ...state });
	}

	function cancelInFlight() {
		opVersion += 1;
		const controller = activeAbort;
		activeAbort = null;
		inFlight = false;
		controller?.abort();
	}

	function applySessionSnapshot(session: AuthSession | null) {
		if (disposed) return;
		state.error = '';
		const active = Boolean(session) && isSessionActive(session?.expiresAt);
		if (!session) {
			state.targetSession = null;
			state.phase = 'done';
			deps.onSessionCleared?.(undefined);
			notify();
			deps.onNavigateLogin?.();
			return;
		}
		if (!active) {
			state.targetSession = null;
			state.phase = 'done';
			deps.onSessionCleared?.('Sesi Anda sudah berakhir. Masuk kembali jika diperlukan.');
			notify();
			deps.onNavigateLogin?.();
			return;
		}
		state.targetSession = session;
		state.phase = 'confirm';
		notify();
	}

	function applySessionUnavailable() {
		if (disposed) return;
		state.targetSession = null;
		state.phase = 'get_error';
		state.error = 'Status sesi belum dapat diperiksa. Periksa sambungan lalu coba lagi.';
		notify();
	}

	async function loadActiveSession(): Promise<void> {
		if (disposed || inFlight) return;
		const controller = new AbortController();
		activeAbort = controller;
		inFlight = true;
		const myVersion = ++opVersion;
		state.phase = 'loading';
		state.error = '';
		notify();

		try {
			const session = await doGetSession({ signal: controller.signal });
			if (disposed || myVersion !== opVersion) return;
			if (session) {
				deps.onSessionLoaded?.(session);
			}
			applySessionSnapshot(session);
		} catch (error) {
			if (disposed || myVersion !== opVersion) return;
			const apiError = normalizeAuthError(error, 'session');
			if (apiError.code === 'ABORTED') return;
			state.targetSession = null;
			state.phase = 'get_error';
			state.error = apiError.message;
			notify();
		} finally {
			if (!disposed && myVersion === opVersion) {
				activeAbort = null;
				inFlight = false;
			}
		}
	}

	async function executeSignOut(isRetry: boolean): Promise<void> {
		if (disposed || inFlight) return;
		if (!state.targetSession) {
			await loadActiveSession();
			return;
		}

		const target = state.targetSession;
		const controller = new AbortController();
		activeAbort = controller;
		inFlight = true;
		const myVersion = ++opVersion;
		state.phase = 'signing_out';
		state.error = '';
		notify();

		try {
			const outcome = await doSignOut(target.csrfToken, { signal: controller.signal });
			if (disposed || myVersion !== opVersion) return;
			state.targetSession = null;
			state.phase = 'done';
			const notice =
				outcome === 'already_expired'
					? 'Sesi Anda sudah berakhir. Masuk kembali jika diperlukan.'
					: 'Anda sudah keluar dari ARSA.';
			deps.onSessionCleared?.(notice);
			notify();
			deps.onNavigateLogin?.();
		} catch (error) {
			if (disposed || myVersion !== opVersion) return;
			const apiError = normalizeAuthError(error, 'signout');
			if (apiError.code === 'ABORTED') return;

			if (apiError.code === 'HTTP_403' || apiError.code === 'CSRF_INVALID' || apiError.code === 'ORIGIN_DENIED') {
				state.phase = 'session_changed';
				state.error = isRetry
					? 'Sesi di peramban tampak berubah sehingga pencabutan sesi sebelumnya tidak dapat dipastikan. Periksa sesi aktif sebelum keluar lagi.'
					: apiError.message;
			} else {
				state.phase = 'delete_error';
				state.error = apiError.message;
			}
			notify();
		} finally {
			if (!disposed && myVersion === opVersion) {
				activeAbort = null;
				inFlight = false;
			}
		}
	}

	function confirmSignOut() {
		return executeSignOut(false);
	}

	function retrySignOut() {
		if (state.targetSession) {
			return executeSignOut(true);
		}
		return loadActiveSession();
	}

	function dispose() {
		disposed = true;
		cancelInFlight();
	}

	return {
		getState: (): LogoutFlowState => ({ ...state }),
		applySessionSnapshot,
		applySessionUnavailable,
		loadActiveSession,
		confirmSignOut,
		retrySignOut,
		recheckActiveSession: loadActiveSession,
		dispose
	};
}
