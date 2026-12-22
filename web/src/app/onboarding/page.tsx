import type { Metadata } from 'next';
import { getInitialOnboardingDraft } from '@/lib/adapters/runtime';
import { OnboardingWizard } from '@/lib/components/OnboardingWizard';

export const metadata: Metadata = {
	title: 'Catat Usaha — ARSA'
};

export default function OnboardingPage() {
	return <OnboardingWizard initialDraft={getInitialOnboardingDraft()} />;
}
