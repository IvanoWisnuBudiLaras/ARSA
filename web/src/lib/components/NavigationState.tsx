'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

interface NavigationStateValue {
	portions: string;
	setPortions: (value: string) => void;
}

const NavigationStateContext = createContext<NavigationStateValue | null>(null);

export function NavigationStateProvider({ children }: { children: ReactNode }) {
	const [portions, setPortions] = useState('');

	return (
		<NavigationStateContext.Provider value={{ portions, setPortions }}>
			{children}
		</NavigationStateContext.Provider>
	);
}

export function useNavigationState(): NavigationStateValue {
	const state = useContext(NavigationStateContext);
	if (!state) throw new Error('NavigationStateProvider belum dipasang.');
	return state;
}
