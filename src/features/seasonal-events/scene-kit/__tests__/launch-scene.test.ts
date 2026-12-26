import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { CreateScene } from '../scene'

import { setSettingsModalOpenState } from '../../../../shared/lib/settings-modal-state'
import { SeasonalEventId } from '../../core/types'
import { launchScene } from '../launch-scene'
import {
	mockAnimationFrames,
	mockCanvasContext,
	mockMotionPreference,
} from './scene-test-kit'

const STILL_TIME = 9

let cleanupScene = () => {}

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
	vi.spyOn(performance, 'now').mockReturnValue(0)
	vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
	vi.stubGlobal('innerWidth', 1280)
	vi.stubGlobal('innerHeight', 764)
	vi.stubGlobal('devicePixelRatio', 1)
	setSettingsModalOpenState(false)
})

afterEach(() => {
	cleanupScene()
	cleanupScene = () => {}
	setSettingsModalOpenState(false)
	document.body.innerHTML = ''
	document.head.innerHTML = ''
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
	vi.useRealTimers()
})

describe('launching a scene', () => {
	it('mounts a decorative canvas that fades in', () => {
		const { animation, canvas } = launch()
		expect(canvas).toHaveAttribute('aria-hidden', 'true')
		expect(canvas).toHaveAttribute('data-seasonal-detail-brightness', '0.6')
		expect([canvas.width, canvas.height]).toEqual([1280, 764])
		expect(canvas.style.opacity).toBe('0')
		animation.runSeconds(2)
		expect(canvas.style.opacity).toBe('1')
	})

	it('steps and draws with the same clock, starting from zero', () => {
		const { animation, scene } = launch()
		expect(scene.draw).toHaveBeenLastCalledWith(
			expect.objectContaining({ time: 0 }),
		)
		expect(scene.step).not.toHaveBeenCalled()
		animation.runFrame(40)
		expect(scene.step).toHaveBeenLastCalledWith({ delta: 0.04, time: 0.04 })
		expect(scene.draw).toHaveBeenLastCalledWith(
			expect.objectContaining({ time: 0.04 }),
		)
	})

	it('skips refreshes that fast displays do not need', () => {
		const { animation, scene } = launch()
		const drawCount = scene.draw.mock.calls.length
		for (let frame = 1; frame <= 12; frame += 1) animation.runFrame(frame * 8)
		expect(scene.draw).toHaveBeenCalledTimes(drawCount + 6)
	})

	it('keeps a picture that still stands, but goes on fading in', () => {
		const { animation, canvas, scene } = launch()
		const drawCount = scene.draw.mock.calls.length
		scene.shouldDraw.mockReturnValue(false)
		animation.runFrame(600)
		expect(scene.draw).toHaveBeenCalledTimes(drawCount)
		expect(Number(canvas.style.opacity)).toBeGreaterThan(0)

		scene.shouldDraw.mockReturnValue(true)
		animation.runFrame(640)
		expect(scene.draw).toHaveBeenCalledTimes(drawCount + 1)
	})

	it('pauses for a hidden tab and continues from the same moment', () => {
		const { animation, scene } = launch()
		animation.runFrame(40)
		vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
		document.dispatchEvent(new Event('visibilitychange'))
		expect(animation.pending.size).toBe(0)

		vi.spyOn(performance, 'now').mockReturnValue(60_000)
		vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
		document.dispatchEvent(new Event('visibilitychange'))
		expect(animation.pending.size).toBe(1)
		animation.runFrame(60_040)
		expect(scene.step).toHaveBeenLastCalledWith({ delta: 0.04, time: 0.08 })
	})

	it('pauses while settings are open and keeps one loop afterwards', () => {
		setSettingsModalOpenState(true)
		const { animation, scene } = launch()
		const drawCount = scene.draw.mock.calls.length
		expect(animation.pending.size).toBe(0)
		setSettingsModalOpenState(false)
		animation.runFrame(40)
		expect(scene.draw).toHaveBeenCalledTimes(drawCount + 1)
		expect(animation.pending.size).toBe(1)
	})

	it('repaints on request while paused, without moving on', () => {
		setSettingsModalOpenState(true)
		const { animation, createScene, scene } = launch()
		const drawCount = scene.draw.mock.calls.length
		createScene.mock.lastCall?.[0].requestRedraw()
		expect(scene.draw).toHaveBeenCalledTimes(drawCount + 1)
		expect(scene.draw).toHaveBeenLastCalledWith(
			expect.objectContaining({ time: 0 }),
		)
		expect(animation.pending.size).toBe(0)
	})

	it('shows one still moment with reduced motion', () => {
		const { animation, canvas, scene } = launch({ isReducedMotion: true })
		expect(canvas.style.opacity).toBe('1')
		expect(animation.pending.size).toBe(0)
		expect(scene.draw).toHaveBeenLastCalledWith(
			expect.objectContaining({ time: STILL_TIME }),
		)
		// Moving parts are stepped into place first.
		expect(scene.step.mock.calls.length).toBeGreaterThanOrEqual(STILL_TIME * 30)
	})

	it('fills a container and pauses while it is out of view', () => {
		let report: (isIntersecting: boolean) => void = () => {}
		const disconnect = vi.fn()
		vi.stubGlobal(
			'IntersectionObserver',
			class {
				disconnect = disconnect
				observe = vi.fn()
				constructor(
					callback: (entries: Array<{ isIntersecting: boolean }>) => void,
				) {
					report = (isIntersecting) => callback([{ isIntersecting }])
				}
			},
		)
		const container = document.createElement('div')
		vi.spyOn(container, 'clientWidth', 'get').mockReturnValue(990)
		vi.spyOn(container, 'clientHeight', 'get').mockReturnValue(506)
		document.body.append(container)

		const { animation, canvas } = launch({ container })
		expect(canvas.parentElement).toBe(container)
		expect(canvas.style.position).toBe('absolute')
		expect([canvas.width, canvas.height]).toEqual([990, 506])
		expect(animation.pending.size).toBe(1)

		report(false)
		expect(animation.pending.size).toBe(0)
		report(true)
		expect(animation.pending.size).toBe(1)

		cleanupScene()
		expect(disconnect).toHaveBeenCalledOnce()
		expect(container).toBeEmptyDOMElement()
	})

	it('responds to motion preference changes', () => {
		const { animation, motion } = launch()
		motion.setReducedMotion(true)
		expect(animation.pending.size).toBe(0)
		motion.setReducedMotion(false)
		expect(animation.pending.size).toBe(1)
	})

	it('replaces the scene once a resize ends, without replaying its opening', () => {
		const { animation, canvas, createScene, scene } = launch()
		animation.runSeconds(20)
		vi.stubGlobal('innerWidth', 390)
		vi.stubGlobal('innerHeight', 844)
		for (let index = 0; index < 5; index += 1) {
			window.dispatchEvent(new Event('resize'))
			vi.advanceTimersByTime(100)
		}
		expect(createScene).toHaveBeenCalledOnce()
		scene.step.mockClear()
		vi.advanceTimersByTime(50)
		expect(createScene).toHaveBeenCalledTimes(2)
		expect(createScene).toHaveBeenLastCalledWith({
			requestRedraw: expect.any(Function),
			stage: expect.objectContaining({ isCompact: true, width: 390 }),
		})
		expect(scene.dispose).toHaveBeenCalledOnce()
		expect([canvas.width, canvas.height]).toEqual([390, 844])
		expect(scene.step.mock.calls[0][0].time).toBeCloseTo(20 - STILL_TIME, 0)
		expect(scene.draw.mock.lastCall?.[0].time).toBeCloseTo(20, 5)
		expect(animation.pending.size).toBe(1)
	})

	it('prepares slow scenes in slices and abandons them when closed', async () => {
		let now = 0
		vi.spyOn(performance, 'now').mockImplementation(() => now)
		const build = vi.fn(() => {
			now += 20
		})
		const { canvas, scene } = launch({ build, pieces: 4 })
		expect(build).toHaveBeenCalledTimes(1)
		await vi.advanceTimersByTimeAsync(0)
		expect(build).toHaveBeenCalledTimes(2)
		cleanupScene()
		await vi.advanceTimersByTimeAsync(1_000)
		expect(build).toHaveBeenCalledTimes(2)
		expect(scene.draw).not.toHaveBeenCalled()
		expect(canvas.isConnected).toBe(false)
	})

	it('removes the canvas when a scene cannot be prepared', async () => {
		const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
		const { animation, canvas } = launch({
			build: () => {
				throw new Error('No WebGL')
			},
		})
		await vi.advanceTimersByTimeAsync(0)
		expect(logError).toHaveBeenCalledOnce()
		expect(canvas.isConnected).toBe(false)
		expect(animation.pending.size).toBe(0)
	})

	it('removes the canvas, frames, timers, and listeners on cleanup', () => {
		const { animation, canvas, createScene, motion, scene } = launch()
		window.dispatchEvent(new Event('resize'))
		cleanupScene()
		expect(scene.dispose).toHaveBeenCalledOnce()
		expect(canvas.isConnected).toBe(false)
		expect(animation.pending.size).toBe(0)
		expect(vi.getTimerCount()).toBe(0)

		window.dispatchEvent(new Event('resize'))
		document.dispatchEvent(new Event('visibilitychange'))
		motion.setReducedMotion(true)
		expect(vi.getTimerCount()).toBe(0)
		expect(animation.pending.size).toBe(0)
		expect(createScene).toHaveBeenCalledOnce()
		cleanupScene()
		expect(scene.dispose).toHaveBeenCalledOnce()
	})
})

const launch = ({
	build = () => {},
	container,
	isReducedMotion = false,
	pieces = 1,
}: {
	build?: () => void
	container?: HTMLElement
	isReducedMotion?: boolean
	pieces?: number
} = {}) => {
	const motion = mockMotionPreference(isReducedMotion)
	const animation = mockAnimationFrames()
	mockCanvasContext()
	const scene = {
		dispose: vi.fn(),
		draw: vi.fn((_: { time: number }) => {}),
		shouldDraw: vi.fn((_: { time: number }) => true),
		step: vi.fn((_: { delta: number; time: number }) => {}),
	}
	const createScene = vi.fn<CreateScene>(function* () {
		for (let piece = 0; piece < pieces; piece += 1) {
			build()
			yield
		}
		return scene
	})
	cleanupScene = launchScene({
		container,
		createScene,
		eventId: SeasonalEventId.Easter,
		stillTime: STILL_TIME,
	})
	const canvas = document.querySelector<HTMLCanvasElement>(
		`canvas[data-seasonal-scene="${SeasonalEventId.Easter}"]`,
	)
	if (!canvas) throw new Error('Expected the scene canvas to mount')
	return { animation, canvas, createScene, motion, scene }
}
