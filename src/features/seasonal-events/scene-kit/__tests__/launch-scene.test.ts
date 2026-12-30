import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { CreateScene, SceneMoment } from '../scene'

import { SeasonalEventId } from '../../core/types'
import { launchScene } from '../launch-scene'
import {
	mockAnimationFrames,
	mockCanvasContext,
	mockMotionPreference,
	mockUnixTime,
	SHARED_START_SECONDS,
} from './scene-test-kit'

const STILL_TIME = 9

let cleanupScene = () => {}

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
	vi.spyOn(performance, 'now').mockReturnValue(0)
	mockUnixTime()
	vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
	vi.stubGlobal('innerWidth', 1280)
	vi.stubGlobal('innerHeight', 764)
	vi.stubGlobal('devicePixelRatio', 1)
})

afterEach(() => {
	cleanupScene()
	cleanupScene = () => {}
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

	it('settles moving parts, then steps and draws at the shared time', () => {
		const { animation, scene } = launch()
		expect(scene.step.mock.calls[0][0].time).toBeCloseTo(
			SHARED_START_SECONDS - STILL_TIME,
			1,
		)
		expect(scene.step.mock.lastCall?.[0].time).toBe(SHARED_START_SECONDS)
		expect(scene.draw).toHaveBeenLastCalledWith(
			expect.objectContaining({ age: 0, time: SHARED_START_SECONDS }),
		)
		scene.step.mockClear()
		animation.runFrame(40)
		const time = SHARED_START_SECONDS + 0.04
		expect(scene.step).toHaveBeenCalledExactlyOnceWith({
			age: 0.04,
			delta: expect.closeTo(0.04),
			time,
		})
		expect(scene.draw).toHaveBeenLastCalledWith(
			expect.objectContaining({ age: 0.04, time }),
		)
	})

	it('shows the same moment as a tab that opened earlier', () => {
		const first = launch()
		first.animation.runSeconds(40)
		const time = first.scene.draw.mock.lastCall?.[0].time
		cleanupScene()

		vi.spyOn(performance, 'now').mockReturnValue(39_984)
		const second = launch()
		second.animation.runFrame(40_000)
		expect(second.scene.draw.mock.lastCall?.[0]).toMatchObject({
			age: 0.016,
			time,
		})
	})

	it('fades out and starts moving parts afresh as the day starts over', () => {
		mockUnixTime(86_400 - 5)
		const { animation, canvas, createScene, scene } = launch()
		animation.runSeconds(3)
		expect(canvas.style.opacity).toBe('1')
		animation.runSeconds(1.98)
		expect(Number(canvas.style.opacity)).toBeLessThan(0.01)
		expect(createScene).toHaveBeenCalledOnce()
		animation.runFrame(5_020)
		expect(createScene).toHaveBeenCalledTimes(2)
		expect(scene.draw.mock.lastCall?.[0].time).toBeLessThan(0.1)
		expect(Number(canvas.style.opacity)).toBeLessThan(0.01)
	})

	it('skips refreshes that fast displays do not need', () => {
		const { animation, scene } = launch()
		const drawCount = scene.draw.mock.calls.length
		for (let frame = 1; frame <= 12; frame += 1) animation.runFrame(frame * 8)
		expect(scene.draw).toHaveBeenCalledTimes(drawCount + 6)
	})

	it('can follow the display, and gives way when the page falls behind', () => {
		const { animation, scene } = launch({ isFollowingDisplay: true })
		let now = 0
		const countDraws = ({
			frames,
			interval,
		}: {
			frames: number
			interval: number
		}) => {
			scene.draw.mockClear()
			for (let frame = 0; frame < frames; frame += 1) {
				now += interval
				animation.runFrame(now)
			}
			return scene.draw.mock.calls.length
		}
		countDraws({ frames: 48, interval: 8 })
		expect(countDraws({ frames: 24, interval: 8 })).toBe(24)
		countDraws({ frames: 24, interval: 12 })
		expect(countDraws({ frames: 24, interval: 8 })).toBeLessThan(24)
	})

	it('shows the canvas of a scene that paints its own', () => {
		const sceneCanvas = document.createElement('canvas')
		const { animation, canvas, createScene } = launch({ sceneCanvas })
		expect(canvas).toBe(sceneCanvas)
		expect(document.querySelectorAll('canvas')).toHaveLength(1)
		expect(canvas).toHaveAttribute('aria-hidden', 'true')
		expect(canvas).toHaveAttribute('data-seasonal-detail-brightness', '0.6')
		expect(canvas.style.position).toBe('fixed')
		animation.runSeconds(2)
		expect(canvas.style.opacity).toBe('1')

		canvas.dispatchEvent(new Event('webglcontextlost'))
		expect(createScene).toHaveBeenCalledTimes(2)
		cleanupScene()
		expect(canvas.isConnected).toBe(false)
		canvas.dispatchEvent(new Event('webglcontextlost'))
		expect(createScene).toHaveBeenCalledTimes(2)
	})

	it('pauses for a hidden tab and continues from the same moment', () => {
		const { animation, scene } = launch()
		animation.runFrame(40)
		vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
		document.dispatchEvent(new Event('visibilitychange'))
		expect(animation.pending.size).toBe(0)

		const drawCount = scene.draw.mock.calls.length
		vi.spyOn(performance, 'now').mockReturnValue(60_000)
		vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
		document.dispatchEvent(new Event('visibilitychange'))
		expect(animation.pending.size).toBe(1)
		expect(scene.draw).toHaveBeenCalledTimes(drawCount)
		animation.runFrame(60_040)
		expect(scene.step).toHaveBeenLastCalledWith({
			age: 0.08,
			delta: expect.closeTo(0.04),
			time: expect.closeTo(SHARED_START_SECONDS + 0.08),
		})
	})

	it('starts a tab that loaded unseen at the moment it is shown', () => {
		vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
		const { animation, scene } = launch()
		vi.spyOn(performance, 'now').mockReturnValue(60_000)
		vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
		document.dispatchEvent(new Event('visibilitychange'))
		animation.runFrame(60_040)
		expect(scene.draw).toHaveBeenLastCalledWith(
			expect.objectContaining({
				age: 0.04,
				time: expect.closeTo(SHARED_START_SECONDS + 60.04),
			}),
		)
	})

	it('repaints on request while paused, without moving on', () => {
		vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
		const { animation, createScene, scene } = launch()
		const drawCount = scene.draw.mock.calls.length
		createScene.mock.lastCall?.[0].requestRedraw()
		expect(scene.draw).toHaveBeenCalledTimes(drawCount + 1)
		expect(scene.draw).toHaveBeenLastCalledWith(
			expect.objectContaining({ time: SHARED_START_SECONDS }),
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

	it('fills a container, starts at zero, and pauses while out of view', () => {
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

		const { animation, canvas, scene } = launch({ container })
		expect(scene.draw).toHaveBeenLastCalledWith(
			expect.objectContaining({ age: 0, time: 0 }),
		)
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
		expect(scene.step.mock.calls[0][0].time).toBeCloseTo(
			SHARED_START_SECONDS + 20 - STILL_TIME,
			0,
		)
		expect(scene.draw.mock.lastCall?.[0].age).toBeCloseTo(20, 5)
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
	isFollowingDisplay,
	isReducedMotion = false,
	pieces = 1,
	sceneCanvas,
}: {
	build?: () => void
	container?: HTMLElement
	isFollowingDisplay?: boolean
	isReducedMotion?: boolean
	pieces?: number
	sceneCanvas?: HTMLCanvasElement
} = {}) => {
	const motion = mockMotionPreference(isReducedMotion)
	const animation = mockAnimationFrames()
	mockCanvasContext()
	const scene = {
		canvas: sceneCanvas,
		dispose: vi.fn(),
		draw: vi.fn((_: SceneMoment) => {}),
		step: vi.fn((_: SceneMoment & { delta: number }) => {}),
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
		isFollowingDisplay,
		stillTime: STILL_TIME,
	})
	const canvas = document.querySelector<HTMLCanvasElement>(
		`canvas[data-seasonal-scene="${SeasonalEventId.Easter}"]`,
	)
	if (!canvas) throw new Error('Expected the scene canvas to mount')
	return { animation, canvas, createScene, motion, scene }
}
