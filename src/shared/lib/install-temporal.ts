/** Adds Temporal to a runtime that lacks it. Native Temporal is left alone. */
export const installTemporal = async (): Promise<void> => {
	if (typeof globalThis.Temporal !== 'undefined') return

	// The extension requires a version of Chrome that has Temporal. Checking here
	// keeps the polyfill out of its build.
	if (process.env.NEXT_PUBLIC_WEATHER_PLEASE_BUILD_TARGET !== 'extension') {
		const { Temporal } = await import('@js-temporal/polyfill')
		Object.defineProperty(globalThis, 'Temporal', {
			configurable: true,
			value: Temporal,
			writable: true,
		})
	}
}
