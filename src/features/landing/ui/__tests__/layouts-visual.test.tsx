import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { LayoutsVisual } from '../layouts-visual'

afterEach(cleanup)

describe('LayoutsVisual', () => {
	it('starts on the default layout and shows the one that is chosen', () => {
		render(<LayoutsVisual />)

		expect(screen.getAllByRole('radio')).toHaveLength(5)
		expect(screen.getByRole('radio', { name: 'Clock' })).toBeChecked()
		expect(screen.getByRole('img')).toHaveAccessibleName(/Clock layout/)

		fireEvent.click(screen.getByRole('radio', { name: 'Soft edge' }))

		expect(screen.getByRole('radio', { name: 'Clock' })).not.toBeChecked()
		expect(screen.getByRole('img')).toHaveAccessibleName(/Soft edge layout/)
	})
})
