import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { DailyPanelWarmUp } from '../panel-warm-up'

vi.mock('@lingui/react/macro', () => ({ Trans: () => null }))

beforeEach(() => {
	vi.useFakeTimers()
	localStorage.clear()
	vi.stubGlobal('matchMedia', () =>
		Object.assign(new EventTarget(), { matches: false }),
	)
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect() {}
			observe() {}
		},
	)
})

afterEach(() => {
	cleanup()
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
	vi.useRealTimers()
})

// In short steps, because React renders only at the end of each one.
const advance = async (durationMs: number) => {
	for (let elapsed = 0; elapsed < durationMs; elapsed += 100)
		await act(() => vi.advanceTimersByTimeAsync(100))
}

const renderWarmUp = () =>
	render(<DailyPanelWarmUp pages={['First page', 'Busiest page']} />)

it('waits for the dashboard to settle, then draws the busiest page out of reach', async () => {
	renderWarmUp()
	await advance(2900)
	expect(screen.queryAllByText('First page')).toHaveLength(0)

	await advance(1500)
	const page = screen.getByText('Busiest page')
	expect(page.closest('[inert][aria-hidden="true"]')).not.toBeNull()
})

it('stops once slides run smoothly, and leaves it at that for the day', async () => {
	const { unmount } = renderWarmUp()
	await advance(10_000)
	expect(screen.queryAllByText('First page')).toHaveLength(0)
	unmount()

	renderWarmUp()
	await advance(4500)
	expect(screen.queryAllByText('First page')).toHaveLength(0)
})

it('waits for a hidden tab to be shown', async () => {
	const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
	renderWarmUp()
	await advance(20_000)
	expect(screen.queryByText('Busiest page')).toBeNull()

	visibility.mockReturnValue(false)
	await advance(1500)
	expect(screen.getByText('Busiest page')).toBeDefined()
})
