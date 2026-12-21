'use client';

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/lib/components/Button';
import { NumberField } from '@/lib/components/NumberField';
import { StatusBadge } from '@/lib/components/StatusBadge';
import type {
	ConfirmedOnboardingSnapshot,
	OnboardingDraft,
	OnboardingFieldErrors,
	OnboardingIngredientDraft,
	OnboardingProductDraft,
	OnboardingStepId,
	OnboardingSupplierDraft
} from '@/lib/contracts/onboarding';
import { formatRupiah, formatRupiahDelta } from '@/lib/utils/format';
import {
	ONBOARDING_STEPS,
	buildOnboardingReview,
	createEmptyIngredient,
	createEmptyProduct,
	createEmptySupplier,
	validateOnboardingStep
} from '@/lib/utils/onboarding';

interface OnboardingWizardProps {
	initialDraft: OnboardingDraft;
}

const STEP_IDS: OnboardingStepId[] = ONBOARDING_STEPS.map((s) => s.id);

export function OnboardingWizard({ initialDraft }: OnboardingWizardProps) {
	const idBase = useId();
	const seqRef = useRef(1);
	const headingRef = useRef<HTMLHeadingElement>(null);
	const errorSummaryRef = useRef<HTMLDivElement>(null);
	const hasMountedRef = useRef(false);

	const [draft, setDraft] = useState<OnboardingDraft>(() => initialDraft);
	const [currentStep, setCurrentStep] = useState<OnboardingStepId>('usaha-periode');
	const [submittedSteps, setSubmittedSteps] = useState<Partial<Record<OnboardingStepId, boolean>>>(
		{}
	);
	const [stepErrors, setStepErrors] = useState<OnboardingFieldErrors>({});
	const [announcement, setAnnouncement] = useState('');
	const [confirmed, setConfirmed] = useState<ConfirmedOnboardingSnapshot | null>(null);

	const currentIndex = STEP_IDS.indexOf(currentStep);
	const currentMeta = ONBOARDING_STEPS[currentIndex];
	const review = useMemo(() => buildOnboardingReview(draft), [draft]);

	const allIngredients = useMemo(() => {
		const list: Array<{
			productId: string;
			productName: string;
			ingredient: OnboardingIngredientDraft;
		}> = [];
		draft.products.forEach((product, pIndex) => {
			const pName = product.name.trim() || `Produk ${pIndex + 1}`;
			product.ingredients.forEach((ingredient) => {
				list.push({ productId: product.id, productName: pName, ingredient });
			});
		});
		return list;
	}, [draft.products]);

	useEffect(() => {
		if (!hasMountedRef.current) {
			hasMountedRef.current = true;
			return;
		}
		headingRef.current?.focus();
	}, [currentStep]);

	function nextLocalId(prefix: string): string {
		const n = seqRef.current++;
		return `${idBase}-${prefix}-${n}`;
	}

	function updateDraft(updater: (prev: OnboardingDraft) => OnboardingDraft) {
		setDraft((prev) => updater(prev));
		if (confirmed) {
			setConfirmed(null);
		}
	}

	function goToStep(target: OnboardingStepId, message?: string) {
		setStepErrors({});
		setCurrentStep(target);
		const targetMeta = ONBOARDING_STEPS.find((s) => s.id === target);
		setAnnouncement(
			message ??
				(targetMeta
					? `Tahap ${targetMeta.number} dari ${ONBOARDING_STEPS.length}: ${targetMeta.label}`
					: '')
		);
	}

	function handleBack() {
		if (currentIndex <= 0) return;
		const prevStep = STEP_IDS[currentIndex - 1];
		goToStep(prevStep);
	}

	function handleNext(event?: FormEvent<HTMLFormElement>) {
		if (event) event.preventDefault();
		if (currentStep === 'tinjauan') {
			handleConfirm();
			return;
		}
		const errors = validateOnboardingStep(currentStep, draft);
		setSubmittedSteps((prev) => ({ ...prev, [currentStep]: true }));
		if (Object.keys(errors).length > 0) {
			setStepErrors(errors);
			const count = Object.keys(errors).length;
			setAnnouncement(
				`Ada ${count} isian pada tahap ${currentMeta.label} yang perlu diperbaiki.`
			);
			requestAnimationFrame(() => {
				errorSummaryRef.current?.focus();
			});
			return;
		}
		const nextStep = STEP_IDS[currentIndex + 1];
		if (nextStep) {
			goToStep(nextStep);
		}
	}

	function handleConfirm() {
		if (!review.canConfirm) {
			setAnnouncement('Draf belum dapat dikonfirmasi. Perbaiki isian yang ditandai terlebih dahulu.');
			return;
		}
		const snapshot: ConfirmedOnboardingSnapshot = {
			draft,
			review,
			confirmedAt: new Date().toLocaleTimeString('id-ID', {
				hour: '2-digit',
				minute: '2-digit'
			})
		};
		setConfirmed(snapshot);
		setAnnouncement(
			`Draf usaha ${draft.businessName.trim()} untuk periode ${review.periodDisplay} telah dikonfirmasi untuk ditinjau.`
		);
	}

	function fieldError(key: string): string | undefined {
		if (stepErrors[key]) return stepErrors[key];
		if (submittedSteps[currentStep]) {
			const live = validateOnboardingStep(currentStep, draft);
			return live[key];
		}
		// Tampilkan penolakan segera untuk volume negatif walaupun belum klik Lanjut.
		if (key.endsWith('.volume')) {
			const live = validateOnboardingStep('produk-resep', draft);
			const msg = live[key];
			if (msg && msg.includes('negatif')) return msg;
		}
		return undefined;
	}

	function clearSingleError(key: string) {
		if (stepErrors[key]) {
			setStepErrors((prev) => {
				const copy = { ...prev };
				delete copy[key];
				return copy;
			});
		}
	}

	function handleAddProduct() {
		const product = createEmptyProduct(nextLocalId('produk'));
		updateDraft((prev) => ({ ...prev, products: [...prev.products, product] }));
		clearSingleError('products');
		setAnnouncement('Satu baris produk baru ditambahkan.');
	}

	function handleRemoveProduct(productId: string) {
		updateDraft((prev) => ({
			...prev,
			products: prev.products.filter((p) => p.id !== productId)
		}));
		setAnnouncement('Produk dihapus dari draf.');
	}

	function handleUpdateProduct(
		productId: string,
		patch: Partial<Omit<OnboardingProductDraft, 'id' | 'ingredients'>>
	) {
		updateDraft((prev) => ({
			...prev,
			products: prev.products.map((p) => (p.id === productId ? { ...p, ...patch } : p))
		}));
		Object.keys(patch).forEach((k) => clearSingleError(`product.${productId}.${k}`));
	}

	function handleAddIngredient(productId: string) {
		const ingredient = createEmptyIngredient(nextLocalId('bahan'));
		updateDraft((prev) => ({
			...prev,
			products: prev.products.map((p) =>
				p.id === productId ? { ...p, ingredients: [...p.ingredients, ingredient] } : p
			)
		}));
		clearSingleError(`product.${productId}.ingredients`);
		setAnnouncement('Satu baris bahan baru ditambahkan.');
	}

	function handleRemoveIngredient(productId: string, ingredientId: string) {
		updateDraft((prev) => ({
			...prev,
			products: prev.products.map((p) =>
				p.id === productId
					? { ...p, ingredients: p.ingredients.filter((ing) => ing.id !== ingredientId) }
					: p
			)
		}));
		setAnnouncement('Bahan dihapus dari produk.');
	}

	function handleUpdateIngredient(
		productId: string,
		ingredientId: string,
		patch: Partial<Omit<OnboardingIngredientDraft, 'id'>>
	) {
		updateDraft((prev) => ({
			...prev,
			products: prev.products.map((p) =>
				p.id === productId
					? {
							...p,
							ingredients: p.ingredients.map((ing) =>
								ing.id === ingredientId ? { ...ing, ...patch } : ing
							)
						}
					: p
			)
		}));
		Object.keys(patch).forEach((k) => clearSingleError(`ingredient.${ingredientId}.${k}`));
	}

	function handleAddSupplier() {
		const supplier = createEmptySupplier(nextLocalId('pemasok'));
		updateDraft((prev) => ({ ...prev, suppliers: [...prev.suppliers, supplier] }));
		setAnnouncement('Satu baris pemasok baru ditambahkan.');
	}

	function handleRemoveSupplier(supplierId: string) {
		updateDraft((prev) => ({
			...prev,
			suppliers: prev.suppliers.filter((s) => s.id !== supplierId),
			products: prev.products.map((p) => ({
				...p,
				ingredients: p.ingredients.map((ing) =>
					ing.supplierId === supplierId ? { ...ing, supplierId: '' } : ing
				)
			}))
		}));
		setAnnouncement('Pemasok dihapus dari draf.');
	}

	function handleUpdateSupplier(
		supplierId: string,
		patch: Partial<Omit<OnboardingSupplierDraft, 'id'>>
	) {
		updateDraft((prev) => ({
			...prev,
			suppliers: prev.suppliers.map((s) => (s.id === supplierId ? { ...s, ...patch } : s))
		}));
		Object.keys(patch).forEach((k) => clearSingleError(`supplier.${supplierId}.${k}`));
	}

	function handleToggleSupplierIngredient(
		supplierId: string,
		productId: string,
		ingredientId: string,
		checked: boolean
	) {
		handleUpdateIngredient(productId, ingredientId, {
			supplierId: checked ? supplierId : ''
		});
	}

	const activeErrorList = Object.values(stepErrors);

	return (
		<div className="onboarding-root">
			<span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
				{announcement}
			</span>

			<header className="onboarding-header">
				<p className="onboarding-kicker">Pencatatan kondisi awal usaha</p>
				<h1 className="onboarding-page-title">Catat usaha, kas, produk, dan pemasok</h1>
				<p className="onboarding-lead">
					Isi bertahap dengan angka dari catatan Anda. Anda dapat kembali ke tahap sebelumnya kapan
					saja tanpa kehilangan isian. Kolom biaya yang dikosongkan tidak dianggap nol.
				</p>
			</header>

			<nav aria-label="Tahap pencatatan usaha" className="stepper-nav">
				<ol className="stepper-list">
					{ONBOARDING_STEPS.map((step, idx) => {
						const isCurrent = step.id === currentStep;
						const isDone = idx < currentIndex;
						return (
							<li key={step.id} className="stepper-item">
								<button
									type="button"
									className={[
										'stepper-btn',
										isCurrent ? 'is-current' : '',
										isDone ? 'is-done' : ''
									]
										.filter(Boolean)
										.join(' ')}
									aria-current={isCurrent ? 'step' : undefined}
									onClick={() => goToStep(step.id)}
								>
									<span className="stepper-num" aria-hidden="true">
										{step.number}
									</span>
									<span className="stepper-label-full">{step.label}</span>
									<span className="stepper-label-short">{step.shortLabel}</span>
								</button>
							</li>
						);
					})}
				</ol>
			</nav>

			<section className="panel onboarding-panel" aria-labelledby="step-heading">
				<div className="panel-head">
					<p className="step-counter">
						Tahap {currentMeta.number} dari {ONBOARDING_STEPS.length}
					</p>
					<h2 id="step-heading" ref={headingRef} tabIndex={-1} className="step-heading">
						{currentMeta.label}
					</h2>
					<p className="panel-desc">{currentMeta.description}</p>
				</div>

				{activeErrorList.length > 0 && currentStep !== 'tinjauan' && (
					<div
						ref={errorSummaryRef}
						tabIndex={-1}
						className="form-error onboarding-error-summary"
						role="alert"
					>
						<p>Periksa isian berikut sebelum melanjutkan:</p>
						<ul>
							{activeErrorList.map((msg, i) => (
								<li key={`${msg}-${i}`}>{msg}</li>
							))}
						</ul>
					</div>
				)}

				{currentStep === 'usaha-periode' && (
					<form className="onboarding-form" onSubmit={handleNext} noValidate>
						<div className="onboarding-grid-2">
							<div className="field onboarding-span-2">
								<label htmlFor="nama-usaha" className="field-label">
									Nama usaha <span className="field-required">(wajib)</span>
								</label>
								<div
									className={
										fieldError('businessName') ? 'field-control has-error' : 'field-control'
									}
								>
									<input
										id="nama-usaha"
										type="text"
										value={draft.businessName}
										onChange={(e) => {
											updateDraft((prev) => ({ ...prev, businessName: e.target.value }));
											clearSingleError('businessName');
										}}
										aria-invalid={Boolean(fieldError('businessName'))}
										aria-describedby={fieldError('businessName') ? 'nama-usaha-error' : undefined}
										className="field-input"
										autoComplete="organization"
									/>
								</div>
								{fieldError('businessName') && (
									<p id="nama-usaha-error" className="field-error" role="alert">
										{fieldError('businessName')}
									</p>
								)}
							</div>

							<div className="field">
								<label htmlFor="jenis-usaha" className="field-label">
									Jenis usaha <span className="field-required">(opsional)</span>
								</label>
								<div className="field-control">
									<input
										id="jenis-usaha"
										type="text"
										value={draft.businessType}
										onChange={(e) =>
											updateDraft((prev) => ({ ...prev, businessType: e.target.value }))
										}
										className="field-input"
									/>
								</div>
								<p className="field-helper">Misalnya bidang makanan, minuman, atau perdagangan.</p>
							</div>

							<div className="field">
								<label htmlFor="label-periode" className="field-label">
									Catatan nama periode <span className="field-required">(opsional)</span>
								</label>
								<div className="field-control">
									<input
										id="label-periode"
										type="text"
										value={draft.periodLabel}
										onChange={(e) =>
											updateDraft((prev) => ({ ...prev, periodLabel: e.target.value }))
										}
										className="field-input"
									/>
								</div>
								<p className="field-helper">Membantu Anda mengenali minggu yang dicatat.</p>
							</div>

							<div className="field">
								<label htmlFor="periode-mulai" className="field-label">
									Tanggal mulai <span className="field-required">(wajib)</span>
								</label>
								<div
									className={
										fieldError('periodStart') ? 'field-control has-error' : 'field-control'
									}
								>
									<input
										id="periode-mulai"
										type="date"
										value={draft.periodStart}
										onChange={(e) => {
											updateDraft((prev) => ({ ...prev, periodStart: e.target.value }));
											clearSingleError('periodStart');
										}}
										aria-invalid={Boolean(fieldError('periodStart'))}
										aria-describedby={fieldError('periodStart') ? 'periode-mulai-error' : undefined}
										className="field-input"
									/>
								</div>
								{fieldError('periodStart') && (
									<p id="periode-mulai-error" className="field-error" role="alert">
										{fieldError('periodStart')}
									</p>
								)}
							</div>

							<div className="field">
								<label htmlFor="periode-selesai" className="field-label">
									Tanggal selesai <span className="field-required">(wajib)</span>
								</label>
								<div
									className={
										fieldError('periodEnd') ? 'field-control has-error' : 'field-control'
									}
								>
									<input
										id="periode-selesai"
										type="date"
										value={draft.periodEnd}
										onChange={(e) => {
											updateDraft((prev) => ({ ...prev, periodEnd: e.target.value }));
											clearSingleError('periodEnd');
										}}
										aria-invalid={Boolean(fieldError('periodEnd'))}
										aria-describedby={
											fieldError('periodEnd') ? 'periode-selesai-error' : undefined
										}
										className="field-input"
									/>
								</div>
								{fieldError('periodEnd') && (
									<p id="periode-selesai-error" className="field-error" role="alert">
										{fieldError('periodEnd')}
									</p>
								)}
							</div>
						</div>

						<div className="onboarding-note">
							<strong>Cara hitung transaksi</strong>
							<p>
								Tahap awal ini mencatat transaksi tunai dalam rupiah utuh selama periode yang Anda
								pilih.
							</p>
						</div>

						<div className="onboarding-actions">
							<Button type="button" variant="ghost" href="/">
								Batal ke Usaha
							</Button>
							<Button type="submit" variant="primary">
								Lanjut ke Kas &amp; Batas Aman
							</Button>
						</div>
					</form>
				)}

				{currentStep === 'kas-batas' && (
					<form className="onboarding-form" onSubmit={handleNext} noValidate>
						<div className="onboarding-grid-3">
							<NumberField
								id="onboarding-saldo-awal"
								label="Saldo awal"
								unitPrefix="Rp"
								min={0}
								required
								value={draft.openingCash}
								onChange={(value) => {
									updateDraft((prev) => ({ ...prev, openingCash: value }));
									clearSingleError('openingCash');
								}}
								helper="Uang tunai yang tersedia di awal periode."
								error={fieldError('openingCash')}
							/>

							<NumberField
								id="onboarding-batas-aman"
								label="Batas aman kas"
								unitPrefix="Rp"
								min={0}
								required
								value={draft.reserveLimit}
								onChange={(value) => {
									updateDraft((prev) => ({ ...prev, reserveLimit: value }));
									clearSingleError('reserveLimit');
								}}
								helper="Uang minimal yang harus tersisa untuk belanja berikutnya."
								error={fieldError('reserveLimit')}
							/>

							<NumberField
								id="onboarding-biaya-tetap"
								label="Biaya tetap minggu ini"
								unitPrefix="Rp"
								min={0}
								required
								value={draft.fixedCost}
								onChange={(value) => {
									updateDraft((prev) => ({ ...prev, fixedCost: value }));
									clearSingleError('fixedCost');
								}}
								helper="Sewa, listrik, atau gaji tetap. Kosong tidak dianggap nol."
								error={fieldError('fixedCost')}
							/>
						</div>

						<div className="onboarding-actions">
							<Button type="button" variant="secondary" onClick={handleBack}>
								Kembali
							</Button>
							<Button type="submit" variant="primary">
								Lanjut ke Produk &amp; Bahan
							</Button>
						</div>
					</form>
				)}

				{currentStep === 'produk-resep' && (
					<form className="onboarding-form" onSubmit={handleNext} noValidate>
						{fieldError('products') && (
							<p className="form-error" role="alert">
								{fieldError('products')}
							</p>
						)}

						{draft.products.length === 0 ? (
							<div className="onboarding-empty-box">
								<p>
									Belum ada produk atau layanan yang dicatat. Tambahkan minimal satu produk agar
									perkiraan penerimaan dan kebutuhan bahan dapat dihitung.
								</p>
								<Button type="button" variant="secondary" onClick={handleAddProduct}>
									Tambah produk
								</Button>
							</div>
						) : (
							<div className="onboarding-stack">
								{draft.products.map((product, pIdx) => {
									const pPrefix = `product.${product.id}`;
									const productLabel = product.name.trim() || `Produk ${pIdx + 1}`;
									return (
										<fieldset key={product.id} className="onboarding-card">
											<legend className="onboarding-card-legend">{productLabel}</legend>

											<div className="onboarding-card-head">
												<h3 className="onboarding-card-title">{productLabel}</h3>
												<Button
													type="button"
													variant="ghost"
													onClick={() => handleRemoveProduct(product.id)}
												>
													Hapus produk
												</Button>
											</div>

											<div className="onboarding-grid-2">
												<div className="field">
													<label htmlFor={`${product.id}-nama`} className="field-label">
														Nama produk <span className="field-required">(wajib)</span>
													</label>
													<div
														className={
															fieldError(`${pPrefix}.name`)
																? 'field-control has-error'
																: 'field-control'
														}
													>
														<input
															id={`${product.id}-nama`}
															type="text"
															value={product.name}
															onChange={(e) =>
																handleUpdateProduct(product.id, { name: e.target.value })
															}
															aria-invalid={Boolean(fieldError(`${pPrefix}.name`))}
															aria-describedby={
																fieldError(`${pPrefix}.name`)
																	? `${product.id}-nama-error`
																	: undefined
															}
															className="field-input"
														/>
													</div>
													{fieldError(`${pPrefix}.name`) && (
														<p
															id={`${product.id}-nama-error`}
															className="field-error"
															role="alert"
														>
															{fieldError(`${pPrefix}.name`)}
														</p>
													)}
												</div>

												<div className="field">
													<label htmlFor={`${product.id}-satuan`} className="field-label">
														Satuan produk <span className="field-required">(wajib)</span>
													</label>
													<div
														className={
															fieldError(`${pPrefix}.unit`)
																? 'field-control has-error'
																: 'field-control'
														}
													>
														<input
															id={`${product.id}-satuan`}
															type="text"
															value={product.unit}
															onChange={(e) =>
																handleUpdateProduct(product.id, { unit: e.target.value })
															}
															aria-invalid={Boolean(fieldError(`${pPrefix}.unit`))}
															aria-describedby={
																fieldError(`${pPrefix}.unit`)
																	? `${product.id}-satuan-error`
																	: undefined
															}
															className="field-input"
														/>
													</div>
													<p className="field-helper">Satuan jual, misalnya porsi, bungkus, atau unit.</p>
													{fieldError(`${pPrefix}.unit`) && (
														<p
															id={`${product.id}-satuan-error`}
															className="field-error"
															role="alert"
														>
															{fieldError(`${pPrefix}.unit`)}
														</p>
													)}
												</div>

												<NumberField
													id={`${product.id}-volume`}
													label="Jumlah terjual"
													unitSuffix={product.unit.trim() || 'satuan'}
													required
													value={product.volume}
													onChange={(value) =>
														handleUpdateProduct(product.id, { volume: value })
													}
													helper="Isi 0 bila tidak ada penjualan. Angka negatif tidak diperbolehkan."
													error={fieldError(`${pPrefix}.volume`)}
												/>

												<NumberField
													id={`${product.id}-harga-jual`}
													label="Harga jual per satuan"
													unitPrefix="Rp"
													min={0}
													required
													value={product.sellingPrice}
													onChange={(value) =>
														handleUpdateProduct(product.id, { sellingPrice: value })
													}
													helper="Harga tunai yang dibayar pembeli per satuan."
													error={fieldError(`${pPrefix}.sellingPrice`)}
												/>
											</div>

											<div className="onboarding-sublist">
												<div className="onboarding-sublist-head">
													<h4>Bahan untuk {productLabel}</h4>
													<Button
														type="button"
														variant="secondary"
														onClick={() => handleAddIngredient(product.id)}
													>
														Tambah bahan
													</Button>
												</div>

												{fieldError(`${pPrefix}.ingredients`) && (
													<p className="field-error" role="alert">
														{fieldError(`${pPrefix}.ingredients`)}
													</p>
												)}

												{product.ingredients.length === 0 ? (
													<p className="field-helper">
														Belum ada bahan untuk produk ini. Tambahkan bahan agar tautan biaya
														terlihat di tinjauan.
													</p>
												) : (
													<div className="onboarding-stack">
														{product.ingredients.map((ing, iIdx) => {
															const iPrefix = `ingredient.${ing.id}`;
															const ingLabel = ing.name.trim() || `Bahan ${iIdx + 1}`;
															return (
																<div key={ing.id} className="onboarding-ingredient-card">
																	<div className="onboarding-card-head">
																		<strong>{ingLabel}</strong>
																		<Button
																			type="button"
																			variant="ghost"
																			onClick={() =>
																				handleRemoveIngredient(product.id, ing.id)
																			}
																		>
																			Hapus bahan
																		</Button>
																	</div>

																	<div className="onboarding-grid-2">
																		<div className="field">
																			<label htmlFor={`${ing.id}-nama`} className="field-label">
																				Nama bahan <span className="field-required">(wajib)</span>
																			</label>
																			<div
																				className={
																					fieldError(`${iPrefix}.name`)
																						? 'field-control has-error'
																						: 'field-control'
																				}
																			>
																				<input
																					id={`${ing.id}-nama`}
																					type="text"
																					value={ing.name}
																					onChange={(e) =>
																						handleUpdateIngredient(product.id, ing.id, {
																							name: e.target.value
																						})
																					}
																					aria-invalid={Boolean(fieldError(`${iPrefix}.name`))}
																					aria-describedby={
																						fieldError(`${iPrefix}.name`)
																							? `${ing.id}-nama-error`
																							: undefined
																					}
																					className="field-input"
																				/>
																			</div>
																			{fieldError(`${iPrefix}.name`) && (
																				<p
																					id={`${ing.id}-nama-error`}
																					className="field-error"
																					role="alert"
																				>
																					{fieldError(`${iPrefix}.name`)}
																				</p>
																			)}
																		</div>

																		<div className="field">
																			<label htmlFor={`${ing.id}-satuan`} className="field-label">
																				Satuan bahan <span className="field-required">(wajib)</span>
																			</label>
																			<div
																				className={
																					fieldError(`${iPrefix}.unit`)
																						? 'field-control has-error'
																						: 'field-control'
																				}
																			>
																				<input
																					id={`${ing.id}-satuan`}
																					type="text"
																					value={ing.unit}
																					onChange={(e) =>
																						handleUpdateIngredient(product.id, ing.id, {
																							unit: e.target.value
																						})
																					}
																					aria-invalid={Boolean(fieldError(`${iPrefix}.unit`))}
																					aria-describedby={
																						fieldError(`${iPrefix}.unit`)
																							? `${ing.id}-satuan-error`
																							: undefined
																					}
																					className="field-input"
																				/>
																			</div>
																			{fieldError(`${iPrefix}.unit`) && (
																				<p
																					id={`${ing.id}-satuan-error`}
																					className="field-error"
																					role="alert"
																				>
																					{fieldError(`${iPrefix}.unit`)}
																				</p>
																			)}
																		</div>

																		<NumberField
																			id={`${ing.id}-jumlah`}
																			label={`Jumlah per ${product.unit.trim() || 'satuan'}`}
																			unitSuffix={ing.unit.trim() || 'satuan'}
																			step={0.01}
																			required
																			value={ing.quantityPerUnit}
																			onChange={(value) =>
																				handleUpdateIngredient(product.id, ing.id, {
																					quantityPerUnit: value
																				})
																			}
																			helper="Harus lebih besar dari nol."
																			error={fieldError(`${iPrefix}.quantityPerUnit`)}
																		/>

																		<NumberField
																			id={`${ing.id}-harga`}
																			label={`Harga per ${ing.unit.trim() || 'satuan'}`}
																			unitPrefix="Rp"
																			min={0}
																			required
																			value={ing.unitPrice}
																			onChange={(value) =>
																				handleUpdateIngredient(product.id, ing.id, {
																					unitPrice: value
																				})
																			}
																			helper="Kosong tidak dianggap nol."
																			error={fieldError(`${iPrefix}.unitPrice`)}
																		/>

																		<div className="field onboarding-span-2">
																			<label htmlFor={`${ing.id}-pemasok`} className="field-label">
																				Pemasok <span className="field-required">(opsional)</span>
																			</label>
																			<div className="field-control">
																				<select
																					id={`${ing.id}-pemasok`}
																					value={ing.supplierId}
																					onChange={(e) =>
																						handleUpdateIngredient(product.id, ing.id, {
																							supplierId: e.target.value
																						})
																					}
																					className="field-input"
																				>
																					<option value="">Belum dipilih</option>
																					{draft.suppliers.map((sup, sIdx) => (
																						<option key={sup.id} value={sup.id}>
																							{sup.name.trim() || `Pemasok ${sIdx + 1}`}
																						</option>
																					))}
																				</select>
																			</div>
																			{draft.suppliers.length === 0 && (
																				<p className="field-helper">
																					Anda dapat menambahkan pemasok pada tahap berikutnya.
																				</p>
																			)}
																		</div>
																	</div>
																</div>
															);
														})}
													</div>
												)}
											</div>
										</fieldset>
									);
								})}

								<div>
									<Button type="button" variant="secondary" onClick={handleAddProduct}>
										Tambah produk lain
									</Button>
								</div>
							</div>
						)}

						<div className="onboarding-actions">
							<Button type="button" variant="secondary" onClick={handleBack}>
								Kembali
							</Button>
							<Button type="submit" variant="primary">
								Lanjut ke Pemasok
							</Button>
						</div>
					</form>
				)}

				{currentStep === 'pemasok' && (
					<form className="onboarding-form" onSubmit={handleNext} noValidate>
						{draft.suppliers.length === 0 ? (
							<div className="onboarding-empty-box">
								<p>
									Belum ada pemasok yang dicatat. Pemasok membantu menelusuri asal kenaikan harga
									bahan ke produk yang terdampak.
								</p>
								<Button type="button" variant="secondary" onClick={handleAddSupplier}>
									Tambah pemasok
								</Button>
							</div>
						) : (
							<div className="onboarding-stack">
								{draft.suppliers.map((supplier, sIdx) => {
									const supPrefix = `supplier.${supplier.id}`;
									const supLabel = supplier.name.trim() || `Pemasok ${sIdx + 1}`;
									return (
										<fieldset key={supplier.id} className="onboarding-card">
											<legend className="onboarding-card-legend">{supLabel}</legend>

											<div className="onboarding-card-head">
												<h3 className="onboarding-card-title">{supLabel}</h3>
												<Button
													type="button"
													variant="ghost"
													onClick={() => handleRemoveSupplier(supplier.id)}
												>
													Hapus pemasok
												</Button>
											</div>

											<div className="onboarding-grid-2">
												<div className="field onboarding-span-2">
													<label htmlFor={`${supplier.id}-nama`} className="field-label">
														Nama pemasok <span className="field-required">(wajib)</span>
													</label>
													<div
														className={
															fieldError(`${supPrefix}.name`)
																? 'field-control has-error'
																: 'field-control'
														}
													>
														<input
															id={`${supplier.id}-nama`}
															type="text"
															value={supplier.name}
															onChange={(e) =>
																handleUpdateSupplier(supplier.id, { name: e.target.value })
															}
															aria-invalid={Boolean(fieldError(`${supPrefix}.name`))}
															aria-describedby={
																fieldError(`${supPrefix}.name`)
																	? `${supplier.id}-nama-error`
																	: undefined
															}
															className="field-input"
														/>
													</div>
													{fieldError(`${supPrefix}.name`) && (
														<p
															id={`${supplier.id}-nama-error`}
															className="field-error"
															role="alert"
														>
															{fieldError(`${supPrefix}.name`)}
														</p>
													)}
												</div>

												<div className="field">
													<label htmlFor={`${supplier.id}-lokasi`} className="field-label">
														Wilayah atau lokasi <span className="field-required">(opsional)</span>
													</label>
													<div className="field-control">
														<input
															id={`${supplier.id}-lokasi`}
															type="text"
															value={supplier.location}
															onChange={(e) =>
																handleUpdateSupplier(supplier.id, { location: e.target.value })
															}
															className="field-input"
														/>
													</div>
												</div>

												<div className="field">
													<label htmlFor={`${supplier.id}-catatan`} className="field-label">
														Catatan kontak atau jadwal{' '}
														<span className="field-required">(opsional)</span>
													</label>
													<div className="field-control">
														<input
															id={`${supplier.id}-catatan`}
															type="text"
															value={supplier.contactNote}
															onChange={(e) =>
																handleUpdateSupplier(supplier.id, { contactNote: e.target.value })
															}
															className="field-input"
														/>
													</div>
												</div>
											</div>

											{allIngredients.length > 0 && (
												<div className="onboarding-sublist">
													<h4>Bahan yang dibeli dari {supLabel}</h4>
													<ul className="checkbox-list">
														{allIngredients.map(({ productId, productName, ingredient }) => {
															const checked = ingredient.supplierId === supplier.id;
															const ingName = ingredient.name.trim() || 'Bahan tanpa nama';
															const cbId = `${supplier.id}-ing-${ingredient.id}`;
															return (
																<li key={cbId}>
																	<label htmlFor={cbId} className="checkbox-row">
																		<input
																			id={cbId}
																			type="checkbox"
																			checked={checked}
																			onChange={(e) =>
																				handleToggleSupplierIngredient(
																					supplier.id,
																					productId,
																					ingredient.id,
																					e.target.checked
																				)
																			}
																		/>
																		<span>
																			{ingName} <span className="muted-inline">({productName})</span>
																		</span>
																	</label>
																</li>
															);
														})}
													</ul>
												</div>
											)}
										</fieldset>
									);
								})}

								<div>
									<Button type="button" variant="secondary" onClick={handleAddSupplier}>
										Tambah pemasok lain
									</Button>
								</div>
							</div>
						)}

						<div className="onboarding-actions">
							<Button type="button" variant="secondary" onClick={handleBack}>
								Kembali
							</Button>
							<Button type="submit" variant="primary">
								Lanjut ke Tinjauan Draf
							</Button>
						</div>
					</form>
				)}

				{currentStep === 'tinjauan' && (
					<div className="onboarding-review">
						<div className={`summary-card accent-${review.status}`}>
							<div className="summary-top">
								<StatusBadge status={review.status} label={review.statusLabel} />
								<p className="period-pill">{review.periodDisplay}</p>
							</div>

							<div className="summary-title-group">
								<p className="business-name">
									{draft.businessName.trim() || 'Nama usaha belum diisi'}
								</p>
								<h3 className="summary-title">{review.headline}</h3>
							</div>

							<dl className="metrics-grid">
								<div className="metric">
									<dt>Perkiraan kas akhir</dt>
									<dd
										className={
											review.projectedCash !== null
												? 'metric-value tabular-num'
												: 'metric-missing'
										}
									>
										{review.projectedCash !== null
											? formatRupiah(review.projectedCash)
											: 'Belum lengkap'}
									</dd>
								</div>
								<div className="metric">
									<dt>Batas aman kas</dt>
									<dd
										className={
											review.reserveLimit !== null
												? 'metric-sub tabular-num'
												: 'metric-missing'
										}
									>
										{review.reserveLimit !== null
											? formatRupiah(review.reserveLimit)
											: 'Belum diisi'}
									</dd>
								</div>
								<div className="metric">
									<dt>Selisih dari batas aman</dt>
									<dd
										className={[
											review.reserveDelta !== null ? 'metric-sub tabular-num' : 'metric-missing',
											review.reserveDelta !== null && review.reserveDelta < 0
												? 'text-critical'
												: '',
											review.reserveDelta !== null && review.reserveDelta > 0
												? 'text-stable'
												: ''
										]
											.filter(Boolean)
											.join(' ')}
									>
										{review.reserveDelta !== null
											? formatRupiahDelta(review.reserveDelta)
											: 'Belum dapat dihitung'}
									</dd>
								</div>
							</dl>
						</div>

						{confirmed && (
							<div className="onboarding-confirmed" role="status" aria-live="polite">
								<strong>Draf usaha siap ditinjau ({confirmed.confirmedAt})</strong>
								<p>
									Draf untuk <strong>{draft.businessName.trim()}</strong> pada periode{' '}
									<strong>{review.periodDisplay}</strong> telah dikonfirmasi pada layar ini.
									Penyimpanan ke layanan server belum dihubungkan pada tahap UI ini.
								</p>
							</div>
						)}

						{review.blockingIssues.length > 0 && (
							<div className="form-error onboarding-error-summary" role="alert">
								<p>Lengkapi atau perbaiki bagian berikut sebelum mengonfirmasi draf:</p>
								<ul className="issue-list">
									{review.blockingIssues.map((issue, idx) => {
										const meta = ONBOARDING_STEPS.find((s) => s.id === issue.step);
										return (
											<li key={`${issue.step}-${idx}`} className="issue-item">
												<span>{issue.message}</span>
												<button
													type="button"
													className="inline-fix-btn"
													onClick={() => goToStep(issue.step)}
												>
													Perbaiki di {meta?.label ?? issue.step}
												</button>
											</li>
										);
									})}
								</ul>
							</div>
						)}

						{review.advisories.length > 0 && (
							<div className="onboarding-warning-box" role="status">
								<strong>Catatan kelengkapan</strong>
								<ul>
									{review.advisories.map((msg, idx) => (
										<li key={`${msg}-${idx}`}>{msg}</li>
									))}
								</ul>
							</div>
						)}

						<section className="review-section" aria-labelledby="review-saldo-heading">
							<div className="review-section-head">
								<h3 id="review-saldo-heading">Ringkasan usaha dan kas</h3>
								<div className="review-edit-links">
									<Button
										type="button"
										variant="ghost"
										onClick={() => goToStep('usaha-periode')}
									>
										Ubah periode
									</Button>
									<Button type="button" variant="ghost" onClick={() => goToStep('kas-batas')}>
										Ubah kas
									</Button>
								</div>
							</div>
							<dl className="meta-list review-meta">
								<div className="meta-row">
									<dt>Nama usaha</dt>
									<dd>{draft.businessName.trim() || 'Belum diisi'}</dd>
								</div>
								{draft.businessType.trim() && (
									<div className="meta-row">
										<dt>Jenis usaha</dt>
										<dd>{draft.businessType.trim()}</dd>
									</div>
								)}
								<div className="meta-row">
									<dt>Periode</dt>
									<dd>{review.periodDisplay}</dd>
								</div>
								<div className="meta-row">
									<dt>Dasar transaksi</dt>
									<dd>Tunai dalam rupiah utuh</dd>
								</div>
								<div className="meta-row">
									<dt>Saldo awal</dt>
									<dd className={review.openingCash !== null ? 'tabular-num' : ''}>
										{review.openingCash !== null
											? formatRupiah(review.openingCash)
											: 'Belum diisi'}
									</dd>
								</div>
								<div className="meta-row">
									<dt>Penerimaan tunai</dt>
									<dd className={review.totalRevenue !== null ? 'tabular-num' : ''}>
										{review.totalRevenue !== null
											? formatRupiah(review.totalRevenue)
											: 'Belum lengkap'}
									</dd>
								</div>
								<div className="meta-row">
									<dt>Total biaya bahan</dt>
									<dd className={review.totalIngredientCost !== null ? 'tabular-num' : ''}>
										{review.totalIngredientCost !== null
											? formatRupiah(review.totalIngredientCost)
											: 'Belum lengkap'}
									</dd>
								</div>
								<div className="meta-row">
									<dt>Biaya tetap</dt>
									<dd className={review.fixedCost !== null ? 'tabular-num' : ''}>
										{review.fixedCost !== null
											? formatRupiah(review.fixedCost)
											: 'Belum diisi'}
									</dd>
								</div>
								<div className="meta-row">
									<dt>Total pengeluaran</dt>
									<dd className={review.totalExpenses !== null ? 'tabular-num' : ''}>
										{review.totalExpenses !== null
											? formatRupiah(review.totalExpenses)
											: 'Belum lengkap'}
									</dd>
								</div>
							</dl>
						</section>

						<section className="review-section" aria-labelledby="review-tautan-heading">
							<div className="review-section-head">
								<h3 id="review-tautan-heading">Tautan bahan ke produk dan pemasok</h3>
								<div className="review-edit-links">
									<Button
										type="button"
										variant="ghost"
										onClick={() => goToStep('produk-resep')}
									>
										Ubah produk &amp; bahan
									</Button>
									<Button type="button" variant="ghost" onClick={() => goToStep('pemasok')}>
										Ubah pemasok
									</Button>
								</div>
							</div>

							{review.ingredientLinks.length === 0 ? (
								<p className="field-helper">
									Belum ada tautan bahan ke produk yang dapat ditampilkan.
								</p>
							) : (
								<>
									<p className="field-helper table-scroll-hint">
										Geser tabel ke samping untuk melihat seluruh kolom harga dan pemasok.
									</p>
									<div className="table-scroll" role="region" aria-label="Tabel tautan bahan ke produk">
									<table className="review-table">
										<thead>
											<tr>
												<th scope="col">Produk</th>
												<th scope="col">Volume</th>
												<th scope="col">Bahan</th>
												<th scope="col">Pemakaian</th>
												<th scope="col">Harga bahan</th>
												<th scope="col">Total bahan</th>
												<th scope="col">Pemasok</th>
											</tr>
										</thead>
										<tbody>
											{review.ingredientLinks.map((link) => (
												<tr key={`${link.productId}-${link.ingredientId}`}>
													<td>{link.productName}</td>
													<td className="tabular-num">
														{link.productVolume !== null
															? `${link.productVolume} ${link.productUnit}`
															: 'Belum valid'}
													</td>
													<td>{link.ingredientName}</td>
													<td className="tabular-num">
														{link.quantityPerUnit !== null
															? `${link.quantityPerUnit} ${link.unit}`
															: 'Belum diisi'}
													</td>
													<td className="tabular-num">
														{link.unitPrice !== null
															? formatRupiah(link.unitPrice)
															: 'Belum diisi'}
													</td>
													<td className="tabular-num">
														{link.totalCostForVolume !== null
															? formatRupiah(link.totalCostForVolume)
															: 'Belum lengkap'}
													</td>
													<td>{link.supplierName ?? 'Belum terhubung'}</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
								</>
							)}
						</section>

						<div className="onboarding-actions">
							<Button type="button" variant="secondary" onClick={handleBack}>
								Kembali
							</Button>
							{confirmed ? (
								<Button
									type="button"
									variant="primary"
									onClick={() => goToStep('produk-resep')}
								>
									Ubah draf
								</Button>
							) : (
								<Button
									type="button"
									variant="primary"
									disabled={!review.canConfirm}
									onClick={handleConfirm}
								>
									Konfirmasi draf
								</Button>
							)}
						</div>
					</div>
				)}
			</section>
		</div>
	);
}
