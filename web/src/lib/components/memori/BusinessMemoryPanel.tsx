'use client';

import { useCallback, useEffect, useState } from 'react';
import { createHttpBusinessMemoryAdapter } from '$lib/adapters/business-memory';
import { Button } from '$lib/components/Button';
import type {
	BusinessMemoryAdapter,
	BusinessMemoryItem,
	BusinessMemorySnapshot
} from '$lib/contracts/business-memory';
import { partitionMemories, validateMemoryValue } from '$lib/utils/business-memory';
import './business-memory.css';

interface BusinessMemoryPanelProps {
	adapter?: BusinessMemoryAdapter;
}

type LoadState = 'loading' | 'ready' | 'error';

const defaultAdapter = createHttpBusinessMemoryAdapter();

export function BusinessMemoryPanel({ adapter = defaultAdapter }: BusinessMemoryPanelProps) {
	const [loadState, setLoadState] = useState<LoadState>('loading');
	const [snapshot, setSnapshot] = useState<BusinessMemorySnapshot | null>(null);
	const [errorMessage, setErrorMessage] = useState('');
	const [actionError, setActionError] = useState('');
	const [actionNotice, setActionNotice] = useState('');
	const [busyId, setBusyId] = useState<string | null>(null);
	const [editingId, setEditingId] = useState<string | null>(null);
	const [draftValue, setDraftValue] = useState('');
	const [draftError, setDraftError] = useState('');
	const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
	const [togglingPersonalization, setTogglingPersonalization] = useState(false);

	const load = useCallback(async () => {
		setLoadState('loading');
		setErrorMessage('');
		try {
			const data = await adapter.loadSnapshot();
			setSnapshot(data);
			setLoadState('ready');
		} catch (error) {
			setLoadState('error');
			setErrorMessage(
				error instanceof Error
					? error.message
					: 'Informasi usaha belum dapat dimuat. Silakan coba lagi.'
			);
		}
	}, [adapter]);

	useEffect(() => {
		void load();
	}, [load]);

	function startEdit(item: BusinessMemoryItem) {
		setEditingId(item.id);
		setDraftValue(item.value);
		setDraftError('');
		setActionError('');
		setActionNotice('');
		setPendingDeleteId(null);
	}

	function cancelEdit() {
		setEditingId(null);
		setDraftValue('');
		setDraftError('');
	}

	async function saveEdit(item: BusinessMemoryItem) {
		const check = validateMemoryValue(draftValue);
		if (!check.valid) {
			setDraftError(check.error);
			return;
		}
		setBusyId(item.id);
		setActionError('');
		setActionNotice('');
		try {
			const updated = await adapter.updateItemValue(item.id, draftValue.trim());
			setSnapshot((prev) =>
				prev
					? { ...prev, items: prev.items.map((row) => (row.id === updated.id ? updated : row)) }
					: prev
			);
			setEditingId(null);
			setDraftValue('');
			setDraftError('');
			setActionNotice(`Catatan "${updated.label}" berhasil diperbarui.`);
		} catch (error) {
			setActionError(
				error instanceof Error
					? error.message
					: 'Perubahan belum dapat disimpan. Nilai lama tetap digunakan.'
			);
		} finally {
			setBusyId(null);
		}
	}

	async function togglePermission(item: BusinessMemoryItem) {
		setBusyId(item.id);
		setActionError('');
		setActionNotice('');
		try {
			const updated = await adapter.updateItemPermission(
				item.id,
				!item.allowedForPersonalization
			);
			setSnapshot((prev) =>
				prev
					? { ...prev, items: prev.items.map((row) => (row.id === updated.id ? updated : row)) }
					: prev
			);
			setActionNotice(
				updated.allowedForPersonalization
					? `Catatan "${updated.label}" diizinkan untuk personalisasi.`
					: `Catatan "${updated.label}" tidak lagi dipakai untuk personalisasi.`
			);
		} catch (error) {
			setActionError(
				error instanceof Error
					? error.message
					: 'Izin penggunaan belum dapat diperbarui.'
			);
		} finally {
			setBusyId(null);
		}
	}

	async function confirmDelete(item: BusinessMemoryItem) {
		setBusyId(item.id);
		setActionError('');
		setActionNotice('');
		try {
			await adapter.deleteItem(item.id);
			setSnapshot((prev) =>
				prev ? { ...prev, items: prev.items.filter((row) => row.id !== item.id) } : prev
			);
			setPendingDeleteId(null);
			setActionNotice(`Catatan "${item.label}" telah dihapus.`);
		} catch (error) {
			setActionError(
				error instanceof Error
					? error.message
					: 'Catatan belum dapat dihapus saat ini. Catatan masih tersimpan.'
			);
		} finally {
			setBusyId(null);
		}
	}

	async function togglePersonalization() {
		if (!snapshot) return;
		setTogglingPersonalization(true);
		setActionError('');
		setActionNotice('');
		try {
			const nextEnabled = await adapter.setPersonalizationEnabled(!snapshot.personalizationEnabled);
			setSnapshot((prev) => (prev ? { ...prev, personalizationEnabled: nextEnabled } : prev));
			setActionNotice(
				nextEnabled
					? 'Personalisasi diaktifkan kembali.'
					: 'Personalisasi dinonaktifkan. Catatan tersimpan tidak dipakai untuk saran baru.'
			);
		} catch (error) {
			setActionError(
				error instanceof Error
					? error.message
					: 'Pengaturan personalisasi belum dapat diperbarui.'
			);
		} finally {
			setTogglingPersonalization(false);
		}
	}

	if (loadState === 'loading') {
		return (
			<section className="bm-shell" aria-busy="true" aria-label="Memuat memori usaha">
				<header className="bm-header">
					<h1 className="bm-title">Informasi yang diingat ARSA</h1>
					<p className="bm-subtitle">Memuat catatan dan preferensi usaha Anda…</p>
				</header>
			</section>
		);
	}

	if (loadState === 'error' || !snapshot) {
		return (
			<section className="bm-shell" aria-label="Gagal memuat memori usaha">
				<header className="bm-header">
					<h1 className="bm-title">Informasi yang diingat ARSA</h1>
				</header>
				<div className="bm-card" role="alert">
					<p className="bm-alert">{errorMessage || 'Informasi usaha belum dapat dimuat.'}</p>
					<div className="bm-actions">
						<Button variant="primary" onClick={() => void load()}>
							Coba muat ulang
						</Button>
					</div>
				</div>
			</section>
		);
	}

	const { active, expired } = partitionMemories(snapshot.items);

	function renderItem(item: BusinessMemoryItem) {
		const isBusy = busyId === item.id;
		const isEditing = editingId === item.id;
		const isConfirmingDelete = pendingDeleteId === item.id;

		return (
			<li key={item.id} className="bm-card">
				<div>
					<h3 className="bm-item-title">{item.label}</h3>
					<p className="bm-meta">
						<strong>Nilai:</strong> {item.value}
					</p>
					<p className="bm-meta">
						<strong>Asal:</strong> {item.sourceLabel}
					</p>
					<p className="bm-meta">
						<strong>Dicatat:</strong> {item.recordedAt} · <strong>Berlaku hingga:</strong>{' '}
						{item.expiresAt}
					</p>
					<p className="bm-meta">
						<strong>Status:</strong>{' '}
						{item.status === 'aktif' ? 'Aktif' : 'Kedaluwarsa'}
					</p>
					<p className="bm-meta">
						<strong>Izin personalisasi:</strong>{' '}
						{item.allowedForPersonalization ? 'Diizinkan' : 'Tidak dipakai'}
					</p>
				</div>

				{isEditing ? (
					<div className="bm-edit-form">
						<label htmlFor={`edit-${item.id}`}>Nilai baru untuk {item.label}</label>
						<input
							id={`edit-${item.id}`}
							type="text"
							value={draftValue}
							onChange={(event) => {
								setDraftValue(event.target.value);
								if (draftError) setDraftError('');
							}}
							disabled={isBusy}
						/>
						{draftError && <p className="bm-alert" role="alert">{draftError}</p>}
						<div className="bm-actions">
							<Button variant="primary" disabled={isBusy} onClick={() => void saveEdit(item)}>
								Simpan koreksi
							</Button>
							<Button variant="secondary" disabled={isBusy} onClick={cancelEdit}>
								Batal
							</Button>
						</div>
					</div>
				) : (
					<div className="bm-actions">
						<Button variant="secondary" disabled={isBusy} onClick={() => startEdit(item)}>
							Koreksi
						</Button>
						<Button variant="secondary" disabled={isBusy} onClick={() => void togglePermission(item)}>
							{item.allowedForPersonalization ? 'Jangan gunakan' : 'Izinkan gunakan'}
						</Button>
						<Button
							variant="secondary"
							disabled={isBusy}
							onClick={() => {
								setPendingDeleteId(item.id);
								setEditingId(null);
								setActionError('');
								setActionNotice('');
							}}
						>
							Hapus
						</Button>
					</div>
				)}

				{isConfirmingDelete && (
					<div className="bm-confirm-delete" role="region" aria-label={`Konfirmasi hapus ${item.label}`}>
						<p>
							<strong>Dampak jika dihapus:</strong> {item.consequenceOnDelete}
						</p>
						<div className="bm-actions">
							<Button variant="primary" disabled={isBusy} onClick={() => void confirmDelete(item)}>
								Konfirmasi hapus
							</Button>
							<Button
								variant="secondary"
								disabled={isBusy}
								onClick={() => setPendingDeleteId(null)}
							>
								Batal hapus
							</Button>
						</div>
					</div>
				)}
			</li>
		);
	}

	return (
		<section className="bm-shell" aria-label="Informasi yang diingat ARSA">
			<header className="bm-header">
				<h1 className="bm-title">Informasi yang diingat ARSA</h1>
				<p className="bm-subtitle">{snapshot.businessName}</p>
				<p className="bm-desc">
					Atur catatan yang boleh dipakai ARSA untuk membantu perhitungan dan saran usaha Anda.
				</p>
			</header>

			<div className="bm-card bm-personalization">
				<p className="bm-meta">
					<strong>Personalisasi:</strong>{' '}
					{snapshot.personalizationEnabled ? 'Aktif' : 'Nonaktif'}
				</p>
				<Button
					variant="secondary"
					disabled={togglingPersonalization}
					onClick={() => void togglePersonalization()}
				>
					{snapshot.personalizationEnabled
						? 'Nonaktifkan personalisasi'
						: 'Aktifkan personalisasi'}
				</Button>
			</div>

			{actionError && <p className="bm-alert" role="alert">{actionError}</p>}
			{actionNotice && <p className="bm-notice" role="status">{actionNotice}</p>}

			{snapshot.items.length === 0 ? (
				<div className="bm-card" role="status">
					<h2 className="bm-group-title">Belum ada informasi tersimpan</h2>
					<p className="bm-desc">
						ARSA belum menyimpan catatan untuk akun usaha ini. Data contoh tidak akan
						ditampilkan sebagai milik Anda.
					</p>
				</div>
			) : (
				<>
					<section className="bm-group" aria-label="Informasi aktif">
						<h2 className="bm-group-title">Aktif ({active.length})</h2>
						{active.length === 0 ? (
							<p className="bm-desc">Tidak ada informasi aktif saat ini.</p>
						) : (
							<ul className="bm-list">{active.map(renderItem)}</ul>
						)}
					</section>

					<section className="bm-group" aria-label="Informasi kedaluwarsa">
						<h2 className="bm-group-title">Kedaluwarsa ({expired.length})</h2>
						{expired.length === 0 ? (
							<p className="bm-desc">Tidak ada informasi kedaluwarsa.</p>
						) : (
							<ul className="bm-list">{expired.map(renderItem)}</ul>
						)}
					</section>
				</>
			)}
		</section>
	);
}
