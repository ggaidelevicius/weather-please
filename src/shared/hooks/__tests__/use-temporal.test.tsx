import { act, cleanup, render, screen } from '@testing-library/react'
import { Suspense } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getDateTime } from '../../lib/time'

vi.mock('@lingui/core/macro', () => ({
	msg: (strings: TemplateStringsArray) => ({ id: strings.join('') }),
	t: (strings: TemplateStringsArray) => strings.join(''),
}))
vi.mock('@lingui/react/macro', () => ({ Trans: () => null }))

const renderDate = async () => {
	const { useTemporal } = await import('../use-temporal')
	const DateText = () =>
		useTemporal() ? (
			<p>
				{getDateTime({ timestamp: 0, timeZone: 'Australia/Perth' })
					.toPlainDate()
					.toLocaleString('en', { day: 'numeric', month: 'long' })}
			</p>
		) : (
			<p>Unavailable</p>
		)

	await act(async () => {
		render(
			<Suspense fallback={<p>Loading</p>}>
				<DateText />
			</Suspense>,
		)
	})
}

beforeEach(() => {
	vi.resetModules()
})

afterEach(() => {
	cleanup()
	vi.doUnmock('@js-temporal/polyfill')
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

describe('useTemporal', () => {
	it('leaves native Temporal in place', async () => {
		const nativeTemporal = globalThis.Temporal

		await renderDate()

		expect(screen.getByText('January 1')).toBeInTheDocument()
		expect(globalThis.Temporal).toBe(nativeTemporal)
	})

	it('loads Temporal in a browser without it', async () => {
		vi.stubGlobal('Temporal', undefined)

		await renderDate()

		expect(await screen.findByText('January 1')).toBeInTheDocument()
	})

	// Files are loaded before Temporal is, so none may use it straight away.
	it.each([
		['dashboard', () => import('../../../pages/demo')],
		[
			'homepage hero',
			() => import('../../../features/landing/ui/hero-new-tab'),
		],
	])('lets the %s files load without Temporal', async (_name, load) => {
		vi.stubGlobal('Temporal', undefined)

		await expect(load()).resolves.toBeDefined()
	})

	it('reports when Temporal cannot be loaded', async () => {
		vi.stubGlobal('Temporal', undefined)
		vi.doMock('@js-temporal/polyfill', () => {
			throw new Error('offline')
		})
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

		await renderDate()

		expect(await screen.findByText('Unavailable')).toBeInTheDocument()
		expect(errorSpy).toHaveBeenCalledWith(
			'Failed to load Temporal',
			expect.anything(),
		)
	})
})
