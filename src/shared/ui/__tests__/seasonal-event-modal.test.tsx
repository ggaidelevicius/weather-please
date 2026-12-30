import type { ComponentProps, ReactNode } from 'react'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { SeasonalEventModal } from '../seasonal-event-modal'

vi.mock('@lingui/react', () => ({
	useLingui: () => ({ i18n: { locale: 'en' } }),
}))

vi.mock('@lingui/react/macro', () => ({
	Trans: ({ children }: { children: ReactNode }) => children,
}))

beforeEach(() => {
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect() {}
			observe() {}
			unobserve() {}
		},
	)
})

afterEach(() => {
	cleanup()
	vi.unstubAllGlobals()
})

it('shows one thought at a time, and starts again after the last', () => {
	renderModal()
	expect(getShownThought()).toBe('First')

	fireEvent.click(screen.getByRole('button', { name: 'Next' }))
	expect(getShownThought()).toBe('Second')

	fireEvent.click(screen.getByRole('button', { name: '3 of 3' }))
	expect(getShownThought()).toBe('Third')

	fireEvent.click(screen.getByRole('button', { name: 'Next' }))
	expect(getShownThought()).toBe('First')

	fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
	expect(getShownThought()).toBe('Third')
})

it('moves between thoughts with the arrow keys and by swiping', () => {
	renderModal()
	const next = screen.getByRole('button', { name: 'Next' })

	fireEvent.keyDown(next, { key: 'ArrowRight' })
	expect(getShownThought()).toBe('Second')
	fireEvent.keyDown(next, { key: 'ArrowLeft' })
	expect(getShownThought()).toBe('First')

	swipe({ from: 200, to: 100 })
	expect(getShownThought()).toBe('Second')
	swipe({ from: 100, to: 200 })
	expect(getShownThought()).toBe('First')
	swipe({ from: 100, to: 120 })
	expect(getShownThought()).toBe('First')
})

it('keeps its other contents in view beneath every thought', () => {
	renderModal({ children: 'Face west' })
	fireEvent.click(screen.getByRole('button', { name: 'Next' }))

	expect(screen.getByText('Face west')).toBeInTheDocument()
})

it('closes from its button and with Escape', () => {
	const onClose = vi.fn()
	renderModal({ onClose })

	fireEvent.click(screen.getByRole('button', { name: 'Close' }))
	expect(onClose).toHaveBeenCalledTimes(1)
	fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
	expect(onClose).toHaveBeenCalledTimes(2)
})

const renderModal = (
	props: Partial<ComponentProps<typeof SeasonalEventModal>> = {},
) =>
	render(
		<SeasonalEventModal
			isOpen
			onClose={vi.fn()}
			thoughts={['First', 'Second', 'Third']}
			title="Geminids"
			{...props}
		/>,
	)

const getShownThought = () =>
	['First', 'Second', 'Third']
		.filter((text) => !screen.getByText(text).closest('[aria-hidden=true]'))
		.join()

const swipe = ({ from, to }: Readonly<{ from: number; to: number }>) => {
	const dialog = screen.getByRole('dialog')
	fireEvent.touchStart(dialog, { touches: [{ clientX: from }] })
	fireEvent.touchEnd(dialog, { changedTouches: [{ clientX: to }] })
}
