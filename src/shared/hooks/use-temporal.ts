import { use } from 'react'

import { installTemporal } from '../lib/install-temporal'

let installation: Promise<boolean> | undefined

/**
 * Suspends while Temporal loads in browsers without it, such as Safari before
 * 27.3. Returns whether Temporal can be used, which is false only when loading
 * it failed.
 */
export const useTemporal = (): boolean => {
	if (typeof globalThis.Temporal !== 'undefined') return true

	installation ??= loadTemporal()
	return use(installation)
}

const loadTemporal = async (): Promise<boolean> => {
	try {
		await installTemporal()
		return true
	} catch (error) {
		console.error('Failed to load Temporal', error)
		return false
	}
}
