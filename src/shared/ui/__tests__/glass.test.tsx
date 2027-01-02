import { act, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { Glass } from '../glass'
import { PANEL_FADE } from '../panel-motion'

const animate = vi.fn(() => ({ cancel: vi.fn() }))

beforeEach(() => {
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect = vi.fn()
			observe = vi.fn()
		},
	)
	vi.stubGlobal('getComputedStyle', (element: HTMLElement) => element.style)
	Object.assign(HTMLElement.prototype, { animate })
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
		function (this: HTMLElement) {
			return this.textContent === 'Setup'
				? new DOMRect(100, 50, 300, 400)
				: new DOMRect(50, 200, 500, 120)
		},
	)
})

afterEach(() => {
	Reflect.deleteProperty(HTMLElement.prototype, 'animate')
	animate.mockClear()
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

it('takes over the shape and look of the glass it grows out of', () => {
	let showClock = () => {}
	const Dashboard = () => {
		const setupRef = useRef<HTMLDivElement>(null)
		const [hasClock, setHasClock] = useState(false)
		showClock = () => setHasClock(true)
		return (
			<>
				<Glass className="setup" fade={PANEL_FADE} ref={setupRef}>
					Setup
				</Glass>
				{hasClock ? (
					<Glass className="clock" fade={PANEL_FADE} originRef={setupRef}>
						Clock
					</Glass>
				) : null}
			</>
		)
	}
	render(<Dashboard />)
	const setup = screen.getByText('Setup')
	setup.style.setProperty('--glass-tint', '0.3')
	expect(animate).not.toHaveBeenCalled()

	act(() => showClock())
	expect(animate).toHaveBeenCalledWith(
		expect.objectContaining({ inset: ['-150px 150px -130px 50px', '0px'] }),
		expect.anything(),
	)
	expect(setup).toHaveAttribute('data-glass-taken')
	const clock = screen.getByText('Clock')
	expect(clock.style.getPropertyValue('--glass-tint')).toBe('0.3')
	// Glass that faded in as well would show the sharp background through it.
	expect(
		clock.querySelector<HTMLElement>('[style*="blur"]')?.style.opacity,
	).toBe('')
})
