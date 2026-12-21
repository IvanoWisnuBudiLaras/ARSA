'use client';

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
	type ReactNode
} from 'react';
import { getInitialDecisionSummary } from '@/lib/adapters/runtime';
import type { DecisionSummaryData } from '@/lib/contracts/decision';
import { validateDraftPortions } from '@/lib/utils/navigation';

const PORTIONS_STORAGE_KEY = 'arsa:draft:simulasi-porsi:v1';

export interface UsahaDraft {
	openingCash: string;
	reserveLimit: string;
	fixedCost: string;
	summary: DecisionSummaryData;
}

function createEmptyUsahaDraft(): UsahaDraft {
	return {
		openingCash: '',
		reserveLimit: '',
		fixedCost: '',
		summary: getInitialDecisionSummary()
	};
}

interface NavigationStateValue {
	portions: string;
	setPortions: (value: string) => void;
	usahaDraft: UsahaDraft;
	updateUsahaDraft: (updater: (prev: UsahaDraft) => UsahaDraft) => void;
	resetUsahaDraft: () => void;
}

const NavigationStateContext = createContext<NavigationStateValue | null>(null);

function syncPortionsStorage(value: string) {
	if (typeof window === 'undefined') return;
	try {
		if (value !== '' && validateDraftPortions(value).valid) {
			window.sessionStorage.setItem(PORTIONS_STORAGE_KEY, value);
		} else {
			window.sessionStorage.removeItem(PORTIONS_STORAGE_KEY);
		}
	} catch {
		// Penyimpanan sementara dapat diblokir di mode privat; state memori tetap dipakai.
	}
}

export function NavigationStateProvider({ children }: { children: ReactNode }) {
	const [portions, setPortionsState] = useState('');
	const [usahaDraft, setUsahaDraft] = useState<UsahaDraft>(() => createEmptyUsahaDraft());
	const hasEditedPortions = useRef(false);

	useEffect(() => {
		if (hasEditedPortions.current) return;
		try {
			const stored = window.sessionStorage.getItem(PORTIONS_STORAGE_KEY);
			if (stored === null) return;
			if (stored !== '' && validateDraftPortions(stored).valid) {
				setPortionsState(stored);
			} else {
				window.sessionStorage.removeItem(PORTIONS_STORAGE_KEY);
			}
		} catch {
			// Abaikan kegagalan akses sessionStorage agar tampilan tetap berjalan.
		}
	}, []);

	const setPortions = useCallback((value: string) => {
		hasEditedPortions.current = true;
		setPortionsState(value);
		syncPortionsStorage(value);
	}, []);

	const updateUsahaDraft = useCallback((updater: (prev: UsahaDraft) => UsahaDraft) => {
		setUsahaDraft(updater);
	}, []);

	const resetUsahaDraft = useCallback(() => {
		setUsahaDraft(createEmptyUsahaDraft());
	}, []);

	return (
		<NavigationStateContext.Provider
			value={{ portions, setPortions, usahaDraft, updateUsahaDraft, resetUsahaDraft }}
		>
			{children}
		</NavigationStateContext.Provider>
	);
}

export function useNavigationState(): NavigationStateValue {
	const state = useContext(NavigationStateContext);
	if (!state) throw new Error('NavigationStateProvider belum dipasang.');
	return state;
}
