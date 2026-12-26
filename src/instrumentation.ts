export const register = async (): Promise<void> => {
	if (
		process.env.NEXT_RUNTIME !== 'nodejs' ||
		typeof globalThis.Temporal !== 'undefined'
	) {
		return
	}

	// Some hosted Node.js 26 runtimes omit Temporal despite supporting it at build time.
	const { installTemporal } = await import('./shared/lib/install-temporal')
	await installTemporal()
}
