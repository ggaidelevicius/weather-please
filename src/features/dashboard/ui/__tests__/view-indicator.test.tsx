import type { ReactNode } from 'react'

import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { FORECAST_VIEW_IDS } from '../../model/view-navigation'
import { ViewIndicator } from '../view-indicator'

vi.mock('@lingui/react/macro', () => ({
	Trans: ({ children }: { children: ReactNode }) => children,
}))

afterEach(() => {
	cleanup()
	vi.restoreAllMocks()
})

const getIndicator = (isVisible: boolean) => (
	<ViewIndicator
		activeViewId="forecast"
		isVisible={isVisible}
		onMouseEnter={vi.fn()}
		onMouseLeave={vi.fn()}
		onSelectView={vi.fn()}
		viewIds={FORECAST_VIEW_IDS}
	/>
)

const getShade = () => document.querySelector('[class*="--edge-shape"]')

describe('ViewIndicator', () => {
	it('dims what is behind the dots only while they show', async () => {
		const { rerender } = render(getIndicator(false))
		expect(getShade()).toBeNull()

		rerender(getIndicator(true))
		expect(getShade()).not.toBeNull()

		rerender(getIndicator(false))
		await waitFor(() => expect(getShade()).toBeNull())
	})

	it.each([
		{ isFromKeyboard: true, name: 'shows for keyboard focus' },
		{ isFromKeyboard: false, name: 'stays hidden for the focus of a click' },
	])('$name', ({ isFromKeyboard }) => {
		render(getIndicator(false))
		const navigation = screen.getByRole('navigation')
		const dot = screen.getByRole('button', { name: 'Show wind view' })
		vi.spyOn(dot, 'matches').mockReturnValue(isFromKeyboard)

		act(() => dot.focus())

		expect(getShade() !== null).toBe(isFromKeyboard)
		expect(navigation).toHaveClass(isFromKeyboard ? 'opacity-100' : 'opacity-0')
	})
})
