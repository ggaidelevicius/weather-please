import type { SeasonalEffectId } from '../core/types'
import type { CreateScene, Scene, SceneStage } from './scene'

import { createSettingsModalAnimationController } from '../../../shared/lib/settings-modal-animation-controller'
import { SEASONAL_EVENT_DETAIL_BRIGHTNESS_ATTRIBUTE } from '../core/effect-blur'
import { getCanvasDpr } from '../core/utils'
import { createGrainPattern, smoothstep } from './drawing'
import { createQualityController } from './quality'
import { createSceneStage } from './scene'

const REVEAL_SECONDS = 1.2
const RESIZE_DELAY_MS = 150
const SETUP_SLICE_MS = 10
const SETTLE_STEP_SECONDS = 1 / 30
// Scenes move slowly, so faster displays need not draw every refresh.
const MIN_FRAME_MS = 12
const MAX_DELTA_SECONDS = 0.05
const DEFAULT_MAX_DPR = 2
const DEFAULT_MAX_PIXELS = 5_000_000
const DEFAULT_DETAIL_BRIGHTNESS = 0.6

type PreparedScene = {
	dpr: number
	scene: Scene
	stage: SceneStage
}

/**
 * Mounts a scene behind the dashboard, or inside a container, and keeps it
 * running. The scene is prepared in the background, then fades in.
 */
export function launchScene({
	container,
	createScene,
	detailBrightness = DEFAULT_DETAIL_BRIGHTNESS,
	eventId,
	maxDpr = DEFAULT_MAX_DPR,
	maxPixels = DEFAULT_MAX_PIXELS,
	stillTime,
}: {
	/** A positioned element to fill. The scene pauses while it is out of view. */
	container?: HTMLElement
	createScene: CreateScene
	/** Dims the scene behind detail views, so their text stays readable. */
	detailBrightness?: number
	eventId: SeasonalEffectId
	maxDpr?: number
	maxPixels?: number
	/** The moment, in seconds, that shows the scene best without motion. */
	stillTime: number
}): () => void {
	if (typeof window === 'undefined') return () => {}

	const canvas = document.createElement('canvas')
	const context = canvas.getContext('2d')
	if (!context) throw new Error('Unable to create seasonal scene canvas')

	const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
	const animationController = createSettingsModalAnimationController()
	const quality = createQualityController()
	const grain = createGrainPattern(context)
	let prepared: null | PreparedScene = null
	let shouldAnimate = !motionPreference.matches
	let hasCanceled = false
	let isInView = true
	let animationFrameId: null | number = null
	let animationGeneration = 0
	let setupGeneration = 0
	let resizeTimeoutId: ReturnType<typeof setTimeout> | undefined
	let lastTime = performance.now()
	let elapsed = 0

	canvas.setAttribute('aria-hidden', 'true')
	canvas.setAttribute('data-seasonal-scene', eventId)
	canvas.setAttribute(
		SEASONAL_EVENT_DETAIL_BRIGHTNESS_ATTRIBUTE,
		String(detailBrightness),
	)
	Object.assign(canvas.style, {
		height: '100%',
		inset: '0',
		opacity: '0',
		pointerEvents: 'none',
		position: container ? 'absolute' : 'fixed',
		width: '100%',
		zIndex: '0',
	})
	const parent = container ?? document.body
	parent.appendChild(canvas)

	const syncReveal = () => {
		canvas.style.opacity = String(
			shouldAnimate ? smoothstep(elapsed / REVEAL_SECONDS) : 1,
		)
	}

	const drawScene = () => {
		if (!prepared) return
		const { dpr, scene, stage } = prepared
		resetContext({ context, scale: stage.pixelRatio })
		scene.draw({ context, time: shouldAnimate ? elapsed : stillTime })
		resetContext({ context, scale: dpr })
		if (grain) {
			context.fillStyle = grain
			context.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr)
		}
		syncReveal()
	}

	const prepareScene = async () => {
		setupGeneration += 1
		const generation = setupGeneration
		const height = Math.max(1, container?.clientHeight ?? window.innerHeight)
		const width = Math.max(1, container?.clientWidth ?? window.innerWidth)
		const dpr =
			getCanvasDpr({ height, maxDpr, maxPixels, width }) * quality.getScale()
		const stage = createSceneStage({
			dpr,
			viewportHeight: height,
			viewportWidth: width,
		})
		const setup = createScene({ requestRedraw: drawScene, stage })
		let deadline = performance.now() + SETUP_SLICE_MS
		let result = setup.next()
		while (!result.done) {
			if (performance.now() >= deadline) {
				await yieldToMain()
				if (hasCanceled || generation !== setupGeneration) return
				deadline = performance.now() + SETUP_SLICE_MS
			}
			result = setup.next()
		}

		const scene = result.value
		settleScene({ scene, stillTime, time: shouldAnimate ? elapsed : stillTime })
		prepared?.scene.dispose?.()
		prepared = { dpr, scene, stage }
		canvas.width = Math.round(width * dpr)
		canvas.height = Math.round(height * dpr)
		quality.restart()
		drawScene()
		syncAnimation()
	}

	const startSetup = () => {
		prepareScene().catch((error: unknown) => {
			if (hasCanceled) return
			console.error(`Failed to prepare the ${eventId} scene`, error)
			cleanup()
		})
	}

	const renderFrame = (time: number, generation: number) => {
		// Settings can resume a queued callback just before visibility changes.
		if (hasCanceled || generation !== animationGeneration) return
		animationFrameId = null
		if (!shouldAnimate || document.hidden) return
		const frameTime = time - lastTime
		if (!animationController.isPaused() && frameTime >= MIN_FRAME_MS) {
			const delta = Math.min(frameTime / 1000, MAX_DELTA_SECONDS)
			lastTime = time
			elapsed += delta
			prepared?.scene.step?.({ delta, time: elapsed })
			if (prepared?.scene.shouldDraw?.({ time: elapsed }) ?? true) drawScene()
			else syncReveal()
			if (quality.reportFrame(frameTime)) startSetup()
		}
		requestFrame(generation)
	}

	const requestFrame = (generation: number) => {
		animationFrameId = animationController.requestAnimationFrame((time) =>
			renderFrame(time, generation),
		)
	}

	const stopAnimation = () => {
		animationGeneration += 1
		if (animationFrameId === null) return
		animationController.cancelAnimationFrame(animationFrameId)
		animationFrameId = null
	}

	const syncAnimation = () => {
		stopAnimation()
		if (!prepared || !shouldAnimate || !isInView || document.hidden) return
		lastTime = performance.now()
		requestFrame(animationGeneration)
	}

	const handleMotionPreferenceChange = () => {
		shouldAnimate = !motionPreference.matches
		stopAnimation()
		// A still scene is posed at another moment, so its state starts afresh.
		startSetup()
	}

	const viewObserver = container
		? new IntersectionObserver((entries) => {
				isInView = entries.at(-1)?.isIntersecting ?? true
				syncAnimation()
			})
		: null

	const handleResize = () => {
		// The old scene stretches to fit until its replacement is ready.
		clearTimeout(resizeTimeoutId)
		resizeTimeoutId = setTimeout(startSetup, RESIZE_DELAY_MS)
	}

	const cleanup = () => {
		if (hasCanceled) return
		hasCanceled = true
		clearTimeout(resizeTimeoutId)
		stopAnimation()
		animationController.dispose()
		viewObserver?.disconnect()
		window.removeEventListener('resize', handleResize)
		document.removeEventListener('visibilitychange', syncAnimation)
		motionPreference.removeEventListener('change', handleMotionPreferenceChange)
		prepared?.scene.dispose?.()
		prepared = null
		canvas.remove()
	}

	if (container) viewObserver?.observe(container)
	window.addEventListener('resize', handleResize)
	document.addEventListener('visibilitychange', syncAnimation)
	motionPreference.addEventListener('change', handleMotionPreferenceChange)
	startSetup()

	return cleanup
}

function resetContext({
	context,
	scale,
}: {
	context: CanvasRenderingContext2D
	scale: number
}) {
	context.setTransform(scale, 0, 0, scale, 0, 0)
	context.globalAlpha = 1
	context.globalCompositeOperation = 'source-over'
}

/** Runs a new scene up to `time`, so moving parts are already in place. */
function settleScene({
	scene,
	stillTime,
	time,
}: {
	scene: Scene
	stillTime: number
	time: number
}) {
	if (!scene.step) return
	let current = Math.max(0, time - stillTime)
	while (current < time) {
		current += SETTLE_STEP_SECONDS
		scene.step({ delta: SETTLE_STEP_SECONDS, time: current })
	}
}

function yieldToMain(): Promise<void> {
	return 'scheduler' in window && 'yield' in window.scheduler
		? window.scheduler.yield()
		: new Promise((resolve) => setTimeout(resolve, 0))
}
