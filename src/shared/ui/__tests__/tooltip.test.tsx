import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { Tooltip } from '../tooltip'

afterEach(cleanup)

const renderTooltip = () =>
	render(
		<div data-testid="clipped" style={{ overflow: 'hidden' }}>
			<Tooltip label="Christmas Day">
				<button type="button">Open event</button>
			</Tooltip>
		</div>,
	)

describe('Tooltip', () => {
	it('shows its label outside any area that would cut it off', () => {
		renderTooltip()
		expect(screen.queryByText('Christmas Day')).not.toBeInTheDocument()

		fireEvent.pointerEnter(screen.getByRole('button'))

		const label = screen.getByText('Christmas Day')
		expect(label).toHaveClass('opacity-100')
		expect(screen.getByTestId('clipped')).not.toContainElement(label)
	})

	it.each(['pointerLeave', 'pointerDown'] as const)(
		'hides its label on %s',
		(eventName) => {
			renderTooltip()
			const button = screen.getByRole('button')
			fireEvent.pointerEnter(button)
			fireEvent[eventName](button)

			expect(screen.getByText('Christmas Day')).toHaveClass('opacity-0')
		},
	)
})
