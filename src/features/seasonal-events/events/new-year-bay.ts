import type { SeasonalEventLocation } from '../core/types'
import type { NewYearBayFirework } from './new-year-bay-fireworks'

import { createSettingsModalAnimationController } from '../../../shared/lib/settings-modal-animation-controller'
import {
	getCurrentDateTime,
	getCurrentTimestamp,
} from '../../../shared/lib/time'
import { SEASONAL_EVENT_DETAIL_BRIGHTNESS_ATTRIBUTE } from '../core/effect-blur'
import { getCanvasDpr } from '../core/utils'
import {
	createNewYearBayTimeline,
	getNewYearBayHour,
	getNewYearBayLight,
	MIDNIGHT_HOUR,
	type NewYearBayEvent,
	smoothstep,
} from './new-year-bay-clock'
import {
	createNewYearBayFirework,
	createStillNewYearBayFireworks,
	getNextFireworkDelay,
	isNewYearBayFinale,
	isNewYearBayFireworkAlive,
} from './new-year-bay-fireworks'
import {
	createNewYearBayScene,
	type NewYearBayScene,
} from './new-year-bay-scene'

const REVEAL_SECONDS = 1.2
const HANDOVER_SECONDS = 5
const STILL_REDRAW_MS = 60_000
const DETAIL_BRIGHTNESS = '0.45'

export async function launchNewYearBay({
	event,
	location,
}: {
	event: NewYearBayEvent
	location?: SeasonalEventLocation
}): Promise<() => void> {
	if (typeof window === 'undefined') return () => {}

	const canvas = document.createElement('canvas')
	const context = canvas.getContext('2d')
	if (!context) throw new Error('Unable to create New Year bay canvas')

	const timeline = createNewYearBayTimeline({
		event,
		location,
		now: getCurrentDateTime(),
	})
	const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
	const animationController = createSettingsModalAnimationController()
	const launchedAt = getNewYearBayHour({
		timeline,
		timestamp: getCurrentTimestamp(),
	})
	const secondsSinceMidnight = (launchedAt.hour - MIDNIGHT_HOUR) * 3600
	// New Year's Day takes over the eve's canvas at midnight, so skip the fade.
	const isHandover =
		launchedAt.isLive &&
		secondsSinceMidnight >= 0 &&
		secondsSinceMidnight < HANDOVER_SECONDS
	let shouldAnimate = !motionPreference.matches
	let hasCanceled = false
	let animationFrameId: null | number = null
	let animationGeneration = 0
	let lastTime = performance.now()
	let elapsed = 0
	let nextFirework = 0
	let fireworks: NewYearBayFirework[] = []
	let scene: NewYearBayScene

	canvas.setAttribute('aria-hidden', 'true')
	canvas.setAttribute('data-new-year-bay', String(timeline.year))
	canvas.setAttribute(
		SEASONAL_EVENT_DETAIL_BRIGHTNESS_ATTRIBUTE,
		DETAIL_BRIGHTNESS,
	)
	Object.assign(canvas.style, {
		inset: '0',
		pointerEvents: 'none',
		position: 'fixed',
		zIndex: '0',
	})
	document.body.appendChild(canvas)

	const getTime = () => {
		const timestamp = getCurrentTimestamp()
		const time = getNewYearBayHour({ timeline, timestamp })
		const secondsAfterMidnight = (time.hour - MIDNIGHT_HOUR) * 3600
		return {
			...time,
			isFireworksHour: secondsAfterMidnight >= 0 && secondsAfterMidnight < 3600,
			// Wall-clock seconds keep the water continuous across the handover.
			seconds: timestamp / 1000,
			secondsAfterMidnight,
		}
	}

	const drawScene = () => {
		const { hour, isFireworksHour, isLive, seconds } = getTime()
		canvas.style.opacity = String(
			shouldAnimate && !isHandover ? smoothstep(elapsed / REVEAL_SECONDS) : 1,
		)
		scene.draw({
			...getNewYearBayLight({
				elapsed: shouldAnimate ? elapsed : Infinity,
				hour,
				timeline,
			}),
			fireworks:
				!shouldAnimate && isFireworksHour
					? createStillNewYearBayFireworks(scene)
					: fireworks,
			hour,
			isLive,
			seconds: shouldAnimate ? seconds : 0,
		})
	}

	const resizeCanvas = () => {
		const width = Math.max(1, window.innerWidth)
		const height = Math.max(1, window.innerHeight)
		const dpr = getCanvasDpr({ height, maxDpr: 2, width })
		canvas.width = Math.round(width * dpr)
		canvas.height = Math.round(height * dpr)
		canvas.style.width = `${width}px`
		canvas.style.height = `${height}px`
		scene = createNewYearBayScene({
			canvas,
			context,
			dpr,
			viewportHeight: height,
			viewportWidth: width,
			year: timeline.year,
		})
		drawScene()
	}

	const updateFireworks = (delta: number) => {
		const { isFireworksHour, secondsAfterMidnight } = getTime()
		for (const firework of fireworks) firework.age += delta
		fireworks = fireworks.filter(isNewYearBayFireworkAlive)
		nextFirework -= delta
		if (!isFireworksHour || nextFirework > 0) return

		fireworks.push(
			createNewYearBayFirework({
				canRiseAboveTiles: scene.canRiseAboveTiles,
				height: scene.height,
				isFinale: isNewYearBayFinale({ secondsAfterMidnight }),
			}),
		)
		nextFirework = getNextFireworkDelay({ secondsAfterMidnight })
	}

	const renderFrame = (time: number, generation: number) => {
		// Settings can resume a queued callback just before visibility changes.
		if (hasCanceled || generation !== animationGeneration) return
		animationFrameId = null
		if (!shouldAnimate || document.hidden) return
		if (!animationController.isPaused()) {
			const delta = Math.max(0, Math.min((time - lastTime) / 1000, 0.05))
			lastTime = time
			elapsed += delta
			updateFireworks(delta)
			drawScene()
		}
		requestFrame(generation)
	}

	const requestFrame = (generation: number) => {
		animationFrameId = animationController.requestAnimationFrame((time) =>
			renderFrame(time, generation),
		)
	}

	const syncAnimation = () => {
		animationGeneration += 1
		if (animationFrameId !== null) {
			animationController.cancelAnimationFrame(animationFrameId)
			animationFrameId = null
		}
		shouldAnimate = !motionPreference.matches
		lastTime = performance.now()
		if (!shouldAnimate) {
			fireworks = []
			drawScene()
		} else if (!document.hidden) {
			requestFrame(animationGeneration)
		}
	}

	// Without animation frames, a still scene keeps up with the clock.
	const stillRedrawId = animationController.setInterval(() => {
		if (!shouldAnimate && !document.hidden) drawScene()
	}, STILL_REDRAW_MS)

	const cleanup = () => {
		hasCanceled = true
		if (animationFrameId !== null) {
			animationController.cancelAnimationFrame(animationFrameId)
		}
		animationController.clearInterval(stillRedrawId)
		animationController.dispose()
		window.removeEventListener('resize', resizeCanvas)
		document.removeEventListener('visibilitychange', syncAnimation)
		motionPreference.removeEventListener('change', syncAnimation)
		canvas.remove()
	}

	try {
		resizeCanvas()
		window.addEventListener('resize', resizeCanvas)
		document.addEventListener('visibilitychange', syncAnimation)
		motionPreference.addEventListener('change', syncAnimation)
		syncAnimation()
	} catch (error) {
		cleanup()
		throw error
	}

	return cleanup
}
