import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { setSettingsModalOpenState } from '../../../../shared/lib/settings-modal-state'
import { SeasonalEventId } from '../../core/types'
import { launchNewYearBay } from '../new-year-bay'
import * as fireworks from '../new-year-bay-fireworks'

let cleanupEffect = () => {}

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
	vi.spyOn(performance, 'now').mockReturnValue(0)
	vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
	vi.stubGlobal('innerWidth', 1024)
	vi.stubGlobal('innerHeight', 768)
	vi.stubGlobal('devicePixelRatio', 1)
	setSettingsModalOpenState(false)
})

afterEach(() => {
	cleanupEffect()
	cleanupEffect = () => {}
	setSettingsModalOpenState(false)
	document.body.innerHTML = ''
	document.head.innerHTML = ''
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
	vi.useRealTimers()
})

describe('New Year bay', () => {
	it('sizes a decorative canvas and follows window resizes', async () => {
		const { canvas } = await launch({ at: '2027-01-01T14:00' })
		expect(canvas).toHaveAttribute('aria-hidden', 'true')
		expect(canvas).toHaveAttribute('data-new-year-bay', '2027')
		expect([canvas.width, canvas.height]).toEqual([1024, 768])

		vi.stubGlobal('innerWidth', 390)
		vi.stubGlobal('innerHeight', 844)
		window.dispatchEvent(new Event('resize'))
		expect([canvas.width, canvas.height]).toEqual([390, 844])
	})

	it('launches nothing before midnight, then fireworks for an hour', async () => {
		const createFirework = vi.spyOn(fireworks, 'createNewYearBayFirework')
		const { animation } = await launch({ at: '2026-12-31T23:59:50' })
		animation.runSeconds(9)
		expect(createFirework).not.toHaveBeenCalled()

		setTime('2027-01-01T00:00:00')
		animation.runSeconds(5)
		expect(createFirework.mock.calls.length).toBeGreaterThan(5)

		setTime('2027-01-01T01:00:00')
		createFirework.mockClear()
		animation.runSeconds(5)
		expect(createFirework).not.toHaveBeenCalled()
	})

	it('keeps fireworks going when the eve is previewed on another date', async () => {
		const createFirework = vi.spyOn(fireworks, 'createNewYearBayFirework')
		const { animation } = await launch({
			at: '2026-06-01T09:00',
			event: SeasonalEventId.NewYearsEve,
		})
		animation.runSeconds(5)
		expect(createFirework).toHaveBeenCalled()
	})

	it('fades in, except when taking over at midnight', async () => {
		const first = await launch({ at: '2026-12-31T20:00' })
		expect(first.canvas.style.opacity).toBe('0')
		first.animation.runSeconds(2)
		expect(first.canvas.style.opacity).toBe('1')
		cleanupEffect()

		const handover = await launch({ at: '2027-01-01T00:00:00' })
		expect(handover.canvas.style.opacity).toBe('1')
	})

	it('shows a still scene that keeps up with the clock with reduced motion', async () => {
		const { animation, canvas, context } = await launch({
			at: '2027-01-01T00:10',
			isReducedMotion: true,
		})
		expect(canvas.style.opacity).toBe('1')
		expect(animation.pending.size).toBe(0)
		const drawCount = context.drawImage.mock.calls.length
		vi.advanceTimersByTime(60_000)
		expect(context.drawImage.mock.calls.length).toBeGreaterThan(drawCount)
	})

	it('responds to motion preference changes', async () => {
		const { animation, motion } = await launch({ at: '2027-01-01T14:00' })
		expect(animation.pending.size).toBe(1)
		motion.setReducedMotion(true)
		expect(animation.pending.size).toBe(0)
		motion.setReducedMotion(false)
		expect(animation.pending.size).toBe(1)
	})

	it('stops requesting frames while hidden and resumes when visible', async () => {
		const { animation } = await launch({ at: '2027-01-01T14:00' })
		vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
		document.dispatchEvent(new Event('visibilitychange'))
		expect(animation.pending.size).toBe(0)
		vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
		document.dispatchEvent(new Event('visibilitychange'))
		expect(animation.pending.size).toBe(1)
	})

	it('pauses while settings are open and keeps one loop afterwards', async () => {
		setSettingsModalOpenState(true)
		const { animation, context } = await launch({ at: '2027-01-01T14:00' })
		const drawCount = context.drawImage.mock.calls.length
		expect(animation.pending.size).toBe(0)

		setSettingsModalOpenState(false)
		document.dispatchEvent(new Event('visibilitychange'))
		animation.runFrame(40)
		expect(context.drawImage.mock.calls.length).toBeGreaterThan(drawCount)
		expect(animation.pending.size).toBe(1)
	})

	it('removes the canvas, frames, timers, and listeners on cleanup', async () => {
		const { animation, context, motion } = await launch({
			at: '2027-01-01T14:00',
		})
		cleanupEffect()
		const drawCount = context.drawImage.mock.calls.length
		expect(document.querySelector('[data-new-year-bay]')).toBeNull()
		expect(animation.pending.size).toBe(0)
		expect(vi.getTimerCount()).toBe(0)

		window.dispatchEvent(new Event('resize'))
		document.dispatchEvent(new Event('visibilitychange'))
		motion.setReducedMotion(true)
		expect(context.drawImage).toHaveBeenCalledTimes(drawCount)
		expect(animation.pending.size).toBe(0)
	})

	it('removes the canvas when the scene cannot be created', async () => {
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
			.mockReturnValueOnce(asCanvasContext(createContext()))
			.mockReturnValue(null)
		mockMotionPreference(false)
		await expect(
			launchNewYearBay({ event: SeasonalEventId.NewYearsDay }),
		).rejects.toThrow('Unable to create New Year bay layer')
		expect(document.querySelector('[data-new-year-bay]')).toBeNull()
	})
})

const launch = async ({
	at,
	event = SeasonalEventId.NewYearsDay,
	isReducedMotion = false,
}: {
	at: string
	event?: SeasonalEventId.NewYearsDay | SeasonalEventId.NewYearsEve
	isReducedMotion?: boolean
}) => {
	setTime(at)
	const motion = mockMotionPreference(isReducedMotion)
	const animation = mockAnimationFrames()
	const context = createContext()
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
		asCanvasContext(context),
	)
	cleanupEffect = await launchNewYearBay({ event })
	const canvas = document.querySelector<HTMLCanvasElement>(
		'canvas[data-new-year-bay]',
	)
	if (!canvas) throw new Error('Expected the bay canvas to mount')
	return { animation, canvas, context, motion }
}

const setTime = (dateTime: string) =>
	vi.setSystemTime(
		Temporal.PlainDateTime.from(dateTime).toZonedDateTime(
			Temporal.Now.timeZoneId(),
		).epochMilliseconds,
	)

const mockAnimationFrames = () => {
	const pending = new Map<number, FrameRequestCallback>()
	let nextId = 0
	let now = 0
	vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
		nextId += 1
		pending.set(nextId, callback)
		return nextId
	})
	vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
		pending.delete(id)
	})
	const runFrame = (time: number) => {
		now = time
		for (const [id, callback] of [...pending]) {
			pending.delete(id)
			callback(time)
		}
	}
	return {
		pending,
		runFrame,
		runSeconds: (seconds: number) => {
			const end = now + seconds * 1000
			while (now < end) runFrame(now + 40)
		},
	}
}

const createContext = () => {
	const gradient = { addColorStop: () => {} }
	return {
		arc: () => {},
		beginPath: () => {},
		clip: () => {},
		closePath: () => {},
		createImageData: (size: ImageData | number, height = 0): ImageData => {
			const width = typeof size === 'number' ? size : size.width
			return {
				colorSpace: 'srgb',
				data: new Uint8ClampedArray(width * height * 4),
				height,
				width,
			}
		},
		createLinearGradient: () => gradient,
		createPattern: () => null,
		createRadialGradient: () => gradient,
		drawImage: vi.fn(),
		fill: () => {},
		fillRect: () => {},
		lineTo: () => {},
		moveTo: () => {},
		putImageData: () => {},
		quadraticCurveTo: () => {},
		rect: () => {},
		restore: () => {},
		rotate: () => {},
		save: () => {},
		scale: () => {},
		setTransform: () => {},
		stroke: () => {},
		translate: () => {},
	}
}

const asCanvasContext = (context: Partial<CanvasRenderingContext2D>) =>
	context as CanvasRenderingContext2D

const mockMotionPreference = (isReducedMotion: boolean) => {
	const target = new EventTarget()
	const query = {
		addEventListener: target.addEventListener.bind(target),
		matches: isReducedMotion,
		removeEventListener: target.removeEventListener.bind(target),
	}
	vi.stubGlobal(
		'matchMedia',
		vi.fn(() => query),
	)
	return {
		setReducedMotion: (shouldReduceMotion: boolean) => {
			query.matches = shouldReduceMotion
			target.dispatchEvent(new Event('change'))
		},
	}
}
