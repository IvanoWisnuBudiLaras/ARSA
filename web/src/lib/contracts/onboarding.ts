import type { StatusKind } from './decision';

export type OnboardingStepId =
	| 'usaha-periode'
	| 'kas-batas'
	| 'produk-resep'
	| 'pemasok'
	| 'tinjauan';

export interface OnboardingStepMeta {
	id: OnboardingStepId;
	number: number;
	label: string;
	shortLabel: string;
	description: string;
}

export interface OnboardingSupplierDraft {
	id: string;
	name: string;
	location: string;
	contactNote: string;
}

export interface OnboardingIngredientDraft {
	id: string;
	name: string;
	unit: string;
	quantityPerUnit: string;
	unitPrice: string;
	supplierId: string;
}

export type OnboardingProductKind = 'produk' | 'layanan';

export interface OnboardingProductDraft {
	id: string;
	kind?: OnboardingProductKind;
	name: string;
	unit: string;
	volume: string;
	sellingPrice: string;
	ingredients: OnboardingIngredientDraft[];
}

export interface OnboardingDraft {
	businessName: string;
	businessType: string;
	periodLabel: string;
	periodStart: string;
	periodEnd: string;
	paymentBasis: 'tunai';
	openingCash: string;
	reserveLimit: string;
	fixedCost: string;
	products: OnboardingProductDraft[];
	suppliers: OnboardingSupplierDraft[];
}

export type OnboardingFieldErrors = Record<string, string>;

export interface OnboardingValidationResult {
	isValid: boolean;
	errors: OnboardingFieldErrors;
	messages: string[];
	stepErrors: Record<Exclude<OnboardingStepId, 'tinjauan'>, OnboardingFieldErrors>;
}

export interface IngredientProductLink {
	ingredientId: string;
	ingredientName: string;
	productId: string;
	productName: string;
	productUnit: string;
	productVolume: number | null;
	supplierId: string;
	supplierName: string | null;
	quantityPerUnit: number | null;
	quantityPerUnitDisplay: string | null;
	unit: string;
	unitPrice: number | null;
	costPerProduct: number | null;
	totalCostForVolume: number | null;
	hasPrice: boolean;
	hasSupplier: boolean;
}

export interface ProductReviewItem {
	productId: string;
	kind: OnboardingProductKind;
	name: string;
	unit: string;
	volume: number | null;
	sellingPrice: number | null;
	revenue: number | null;
	costPerProduct: number | null;
	totalIngredientCost: number | null;
	ingredientCount: number;
}

export interface OnboardingReviewSummary {
	periodDisplay: string;
	openingCash: number | null;
	reserveLimit: number | null;
	fixedCost: number | null;
	totalRevenue: number | null;
	totalIngredientCost: number | null;
	totalExpenses: number | null;
	projectedCash: number | null;
	reserveDelta: number | null;
	baselineDelta: number | null;
	status: StatusKind;
	statusLabel: string;
	headline: string;
	products: ProductReviewItem[];
	ingredientLinks: IngredientProductLink[];
	blockingIssues: Array<{
		step: Exclude<OnboardingStepId, 'tinjauan'>;
		fieldKey?: string;
		message: string;
	}>;
	advisories: string[];
	canConfirm: boolean;
}

export interface ConfirmedOnboardingSnapshot {
	draft: OnboardingDraft;
	review: OnboardingReviewSummary;
	confirmedAt: string;
}
