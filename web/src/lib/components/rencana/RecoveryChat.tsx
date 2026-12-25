'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createHttpRecoveryChatAdapter } from '$lib/adapters/recovery-chat';
import { Button } from '$lib/components/Button';
import type {
	ChatMessage,
	ChatProcessingState,
	RecoveryAssistantPayload,
	RecoveryChatAdapter
} from '$lib/contracts/recovery-chat';
import { formatRupiah, formatRupiahDelta } from '$lib/utils/format';
import {
	isStaleRequest,
	SECTION_LABELS,
	validateChatMessage
} from '$lib/utils/recovery-chat';
import './recovery-chat.css';

interface RecoveryChatProps {
	businessId?: string;
	adapter?: RecoveryChatAdapter;
}

const defaultAdapter = createHttpRecoveryChatAdapter();

export function RecoveryChat({
	businessId = 'usaha-aktif',
	adapter = defaultAdapter
}: RecoveryChatProps) {
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [draft, setDraft] = useState('');
	const [validationError, setValidationError] = useState<string | null>(null);
	const [processingState, setProcessingState] = useState<ChatProcessingState>('idle');
	const [statusMessage, setStatusMessage] = useState<string | null>(null);
	const [lastFailedText, setLastFailedText] = useState<string | null>(null);
	const [showScrollToLatest, setShowScrollToLatest] = useState(false);

	const feedRef = useRef<HTMLDivElement | null>(null);
	const isNearBottomRef = useRef(true);
	const isSendingRef = useRef(false);
	const activeSeqRef = useRef(0);
	const abortControllerRef = useRef<AbortController | null>(null);

	const inputId = useId();
	const errorId = useId();
	const hintId = useId();

	const latestPayload: RecoveryAssistantPayload | undefined = messages.at(-1)?.payload;
	const pendingText = useRef('');

	useEffect(() => {
		const el = feedRef.current;
		if (!el) return;
		if (isNearBottomRef.current) {
			el.scrollTop = el.scrollHeight;
			setShowScrollToLatest(false);
		} else if (messages.length > 0) {
			setShowScrollToLatest(true);
		}
	}, [messages]);

	useEffect(() => {
		return () => {
			abortControllerRef.current?.abort();
		};
	}, []);

	function handleFeedScroll() {
		const el = feedRef.current;
		if (!el) return;
		const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
		const nearBottom = distanceFromBottom < 48;
		isNearBottomRef.current = nearBottom;
		if (nearBottom) {
			setShowScrollToLatest(false);
		}
	}

	function scrollToLatest() {
		const el = feedRef.current;
		if (!el) return;
		el.scrollTop = el.scrollHeight;
		isNearBottomRef.current = true;
		setShowScrollToLatest(false);
	}

	async function submitMessage(rawText: string) {
		if (isSendingRef.current) {
			return;
		}

		const checked = validateChatMessage(rawText);
		if (!checked.valid) {
			setValidationError(checked.error ?? 'Pertanyaan belum valid.');
			return;
		}

		setValidationError(null);
		setStatusMessage(null);
		setLastFailedText(null);
		isSendingRef.current = true;
		setProcessingState('sending');

		const seq = activeSeqRef.current + 1;
		activeSeqRef.current = seq;
		const controller = new AbortController();
		abortControllerRef.current = controller;

		const userMsg: ChatMessage = {
			id: `user-${seq}`,
			role: 'user',
			createdAt: new Date().toISOString(),
			text: checked.trimmed
		};

		setMessages((prev) => [...prev, userMsg]);
		pendingText.current = checked.trimmed;
		setDraft('');

		try {
			const result = await adapter.sendMessage({
				businessId,
				message: checked.trimmed,
				requestSeq: seq,
				signal: controller.signal
			});

			if (isStaleRequest(seq, activeSeqRef.current)) {
				return;
			}

			if (!result.ok || !result.payload) {
				setProcessingState(result.unavailable ? 'unavailable' : 'error');
				setStatusMessage(
					result.errorMessage ??
						'Asisten belum dapat menjawab. Anda tetap dapat membandingkan pilihan secara manual.'
				);
				setLastFailedText(checked.trimmed);
				setDraft((current) => current || checked.trimmed);
				return;
			}

			const assistantMsg: ChatMessage = {
				id: `assistant-${seq}`,
				role: 'assistant',
				createdAt: new Date().toISOString(),
				payload: result.payload
			};

			setMessages((prev) => [...prev, assistantMsg]);
			setProcessingState('idle');
			setStatusMessage(null);
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') {
				if (!isStaleRequest(seq, activeSeqRef.current)) {
					setProcessingState('cancelled');
					setStatusMessage('Permintaan dihentikan. Draf Anda tetap tersedia.');
					setDraft((current) => current || checked.trimmed);
				}
				return;
			}

			if (!isStaleRequest(seq, activeSeqRef.current)) {
				setProcessingState('unavailable');
				setStatusMessage(
					'Terjadi gangguan saat menghubungi asisten. Pertanyaan Anda tetap tersimpan.'
				);
				setLastFailedText(checked.trimmed);
				setDraft((current) => current || checked.trimmed);
			}
		} finally {
			if (!isStaleRequest(seq, activeSeqRef.current)) {
				isSendingRef.current = false;
				abortControllerRef.current = null;
			}
		}
	}

	function handleCancel() {
		if (!isSendingRef.current) return;
		activeSeqRef.current += 1;
		const cancelled = pendingText.current;
		setDraft(current => current || cancelled);
		abortControllerRef.current?.abort();
		isSendingRef.current = false;
		setProcessingState('cancelled');
		setStatusMessage('Permintaan dihentikan sebelum jawaban selesai.');
	}

	function handleRetry() {
		const target = draft || lastFailedText || '';
		void submitMessage(target);
	}

	function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			void submitMessage(draft);
		}
	}

	const isSending = processingState === 'sending';

	return (
		<section className="recovery-workspace" aria-label="Ruang tanya jawab pemulihan usaha">
			<div className="recovery-panel">
				<header className="recovery-header">
					<div>
						<h1 className="recovery-title">Asisten Pemulihan Usaha</h1>
						<p className="recovery-subtitle">
							Tanyakan pilihan harga, biaya, atau sisa kas dengan bahasa sehari-hari.
						</p>
					</div>
					<a className="recovery-manual-link" href="/">
						Hitung manual
					</a>
				</header>

				<div className="sr-only" role="status" aria-live="polite">
					{isSending
						? 'Sedang menyiapkan perbandingan dan jawaban usaha.'
						: statusMessage
							? statusMessage
							: latestPayload
								? `Jawaban siap: ${latestPayload.headline}`
								: ''}
				</div>

				<div className="chat-feed-wrap">
					<div
						ref={feedRef}
						className="chat-feed"
						onScroll={handleFeedScroll}
						aria-label="Riwayat percakapan pemulihan"
					>
						{messages.length === 0 ? (
							<div className="chat-empty">
								<h2 className="chat-empty-title">Belum ada pertanyaan di sesi ini</h2>
								<p className="chat-empty-desc">
									Tulis kondisi usaha atau pertanyaan Anda di bawah, misalnya cara menutup kekurangan kas
									minggu ini. Jika asisten sedang tidak tersedia, Anda tetap bisa menghitung lewat{' '}
									<a href="/">perbandingan manual</a>.
								</p>
							</div>
						) : (
							messages.map((msg) =>
								msg.role === 'user' ? (
									<article key={msg.id} className="chat-msg chat-msg-user" aria-label="Pertanyaan Anda">
										<span className="chat-msg-meta">Anda</span>
										<p className="chat-msg-text">{msg.text}</p>
									</article>
								) : (
									<article
										key={msg.id}
										className="chat-msg chat-msg-assistant"
										aria-label="Jawaban asisten"
									>
										<span className="chat-msg-meta">Ringkasan Asisten</span>
										{msg.payload && (
											<>
												<h2 className="chat-headline">{msg.payload.headline}</h2>
												<div className="chat-sections">
													{msg.payload.sections.map((section, idx) => (
														<div
															key={`${msg.id}-${section.kind}-${idx}`}
															className={`chat-section-block chat-section-${section.kind}`}
														>
															<div className="chat-section-head">
																<span className={`chat-kind-tag chat-kind-${section.kind}`}>
																	{SECTION_LABELS[section.kind]}
																</span>
																<h3 className="chat-section-title">{section.title}</h3>
															</div>
															<ul className="chat-section-list">
																{section.items.map((line, lineIdx) => (
																	<li key={lineIdx}>{line}</li>
																))}
															</ul>
														</div>
													))}
												</div>

												{msg.payload.sources.length > 0 && (
													<div className="chat-sources">
														<p className="chat-sources-title">Rujukan angka dan sumber:</p>
														<ul className="chat-sources-list">
															{msg.payload.sources.map((src) => (
																<li key={src.id}>
																	<a className="chat-source-link" href={src.href}>
																		{src.label}
																	</a>
																</li>
															))}
														</ul>
													</div>
												)}
											</>
										)}
									</article>
								)
							)
						)}
					</div>

					{showScrollToLatest && (
						<button type="button" className="chat-scroll-btn" onClick={scrollToLatest}>
							Ke pesan terbaru
						</button>
					)}
				</div>

				{isSending && (
					<div className="chat-status-box" role="status">
						<span>Memeriksa catatan usaha dan menyiapkan perbandingan...</span>
						<Button variant="secondary" onClick={handleCancel}>
							Hentikan jawaban
						</Button>
					</div>
				)}

				{(processingState === 'error' ||
					processingState === 'unavailable' ||
					processingState === 'cancelled') &&
					statusMessage && (
						<div
							className={`chat-status-box ${processingState === 'cancelled' ? '' : 'chat-status-error'}`}
							role="alert"
						>
							<span>{statusMessage}</span>
							<div className="chat-status-actions">
								<Button variant="secondary" onClick={handleRetry}>
									Coba lagi
								</Button>
								<Button variant="ghost" href="/">
									Buka perbandingan manual
								</Button>
							</div>
						</div>
					)}

				<form
					className="chat-composer"
					onSubmit={(event) => {
						event.preventDefault();
						void submitMessage(draft);
					}}
					noValidate
				>
					<label className="chat-label" htmlFor={inputId}>
						Pertanyaan untuk asisten usaha
					</label>
					<textarea
						id={inputId}
						className="chat-textarea"
						value={draft}
						onChange={(event) => {
							setDraft(event.target.value);
							if (validationError) setValidationError(null);
						}}
						onKeyDown={handleKeyDown}
						aria-describedby={validationError ? `${hintId} ${errorId}` : hintId}
						aria-invalid={validationError ? 'true' : undefined}
						rows={3}
						placeholder="Tulis pertanyaan tentang sisa kas, harga jual, atau biaya bahan..."
					/>
					<p id={hintId} className="chat-hint">
						Tekan Enter untuk mengirim, atau Shift+Enter untuk baris baru.
					</p>
					{validationError && (
						<p id={errorId} className="chat-validation-error" role="alert">
							{validationError}
						</p>
					)}
					<div className="chat-composer-actions">
						<Button type="submit" variant="primary" disabled={isSending}>
							{isSending ? 'Sedang memproses...' : 'Kirim pertanyaan'}
						</Button>
					</div>
				</form>
			</div>

			<aside className="recovery-side" aria-label="Ringkasan angka dan langkah lanjut">
				<h2 className="recovery-side-title">Perbandingan skenario</h2>
				{latestPayload && latestPayload.comparison.length > 0 ? (
					<div className="comparison-table-wrap">
						<table className="comparison-table">
							<thead>
								<tr>
									<th scope="col">Pilihan</th>
									<th scope="col" className="num">
										Kas akhir
									</th>
									<th scope="col" className="num">
										Dari batas aman
									</th>
								</tr>
							</thead>
							<tbody>
								{latestPayload.comparison.map((row) => (
									<tr key={row.id}>
										<td>{row.label}</td>
										<td className="num">{formatRupiah(row.projectedCash)}</td>
										<td className="num">{formatRupiahDelta(row.reserveDelta)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : (
					<p className="recovery-subtitle">
						Angka perbandingan akan tampil di sini setelah pertanyaan Anda dijawab berdasarkan data usaha.
					</p>
				)}

				<div className="side-links">
					<Button variant="primary" href="/rencana/draf" fullWidth>
						Tinjau draf rencana
					</Button>
					<Button variant="secondary" href="/" fullWidth>
						Bandingkan manual di Usaha
					</Button>
				</div>
			</aside>
		</section>
	);
}
