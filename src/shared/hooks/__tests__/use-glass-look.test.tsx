import { act, cleanup, render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, expect, it, vi } from 'vitest'

import { pauseGlassLook, useGlassLook } from '../use-glass-look'

afterEach(() => {
	cleanup()
	vi.restoreAllMocks()
	vi.useRealTimers()
	vi.unstubAllGlobals()
})

it('measures a panel as soon as it has a height, instead of showing the fallback', () => {
	let handleResize = () => {}
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect = vi.fn()
			observe = vi.fn()
			constructor(callback: () => void) {
				handleResize = callback
			}
		},
	)
	const context = {
		canvas: { height: 0, width: 0 },
		fillRect: vi.fn(),
		// A black background, over which glass can be at its clearest.
		getImageData: (_x: number, _y: number, width: number, height: number) => ({
			data: new Uint8ClampedArray(width * height * 4),
		}),
	}
	const createElement = document.createElement.bind(document)
	vi.spyOn(document, 'createElement').mockImplementation((name: string) =>
		Object.assign(
			createElement(name),
			name === 'canvas' && { getContext: () => context },
		),
	)
	let height = 0
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
		() => new DOMRect(0, 0, 240, height),
	)
	vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(240)

	let look: ReturnType<typeof useGlassLook> | undefined
	const Panel = () => {
		const ref = useRef<HTMLDivElement>(null)
		look = useGlassLook(ref)
		return <div ref={ref} />
	}
	render(<Panel />)
	expect(look?.tint.get()).toBe(0.66)

	height = 120
	act(() => handleResize())
	expect(look?.tint.get()).toBe(0.1)
	expect(look?.textOpacity.get()).toBe(0.64)
})

it('does not read the background while it is paused', () => {
	vi.useFakeTimers()
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect = vi.fn()
			observe = vi.fn()
		},
	)
	const getImageData = vi.fn(
		(_x: number, _y: number, width: number, height: number) => ({
			data: new Uint8ClampedArray(width * height * 4),
		}),
	)
	const context = {
		canvas: { height: 0, width: 0 },
		fillRect: vi.fn(),
		getImageData,
	}
	const createElement = document.createElement.bind(document)
	vi.spyOn(document, 'createElement').mockImplementation((name: string) =>
		Object.assign(
			createElement(name),
			name === 'canvas' && { getContext: () => context },
		),
	)
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
		new DOMRect(0, 0, 240, 120),
	)
	vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(240)
	const Panel = () => {
		const ref = useRef<HTMLDivElement>(null)
		useGlassLook(ref)
		return <div ref={ref} />
	}
	render(<Panel />)
	expect(getImageData).toHaveBeenCalledTimes(1)

	pauseGlassLook(500)
	act(() => vi.advanceTimersByTime(450))
	expect(getImageData).toHaveBeenCalledTimes(1)

	act(() => vi.advanceTimersByTime(200))
	expect(getImageData).toHaveBeenCalledTimes(2)
})
