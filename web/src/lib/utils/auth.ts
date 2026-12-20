export function isValidEmail(raw: string): boolean {
	const email = raw.trim();
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidAuthCode(raw: string): boolean {
	return raw.trim().length > 0 && raw.trim().length <= 2000;
}
