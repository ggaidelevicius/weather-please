import type { SeasonalEffectId } from '../core/types'
import type { CreateScene, Scene, SceneMoment, SceneStage } from './scene'

import { SEASONAL_EVENT_DETAIL_BRIGHTNESS_ATTRIBUTE } from '../core/effect-blur'
import { getCanvasDpr } from '../core/utils'
import { createGrainPattern, smoothstep } from './drawing'
import { createPacer } from './pacer'
import { createQualityController } from './quality'
import { createSceneStage } from './scene'
import { createSharedClock, getDayFade } from './shared-clock'

const REVEAL_SECONDS = 1.2
const RESIZE_DELAY_MS = 150
const SETUP_SLICE_MS = 10
const SETTLE_STEP_SECONDS = 1 / 30
// Scenes move slowly, so faster displays need not draw every refresh.
const MIN_FRAME_MS = 12
// Scenes that follow the display draw every refresh up to 165Hz, and every second
// one on displays that are faster still.
const FOLLOWING_MIN_FRAME_MS = 5.5
const MAX_DELTA_SECONDS = 0.05
const DEFAULT_MAX_DPR = 2
const DEFAULT_MAX_PIXELS = 5_000_000
const DEFAULT_DETAIL_BRIGHTNESS = 0.6

type PreparedScene = {
	dpr: number
	scene: Scene
	stage: SceneStage
	/** The time that `scene.step` has reached. */
	steppedTime: number
}

/**
 * Mounts a scene behind the dashboard, or inside a container, and keeps it
 * running. The scene is prepared in the background, then fades in. Behind the
 * dashboard, every tab shows the same moment. In a container, it starts at zero.
 */
export function launchScene({
	container,
	createScene,
	detailBrightness = DEFAULT_DETAIL_BRIGHTNESS,
	eventId,
	isFollowingDisplay = false,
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
	/** Draws as often as the display refreshes, while the page keeps up. */
	isFollowingDisplay?: boolean
	maxDpr?: number
	maxPixels?: number
	/** The moment, in seconds, that shows the scene best without motion. */
	stillTime: number
}): () => void {
	if (typeof window === 'undefined') return () => {}

	let canvas = document.createElement('canvas')
	const context = canvas.getContext('2d')
	if (!context) throw new Error('Unable to create seasonal scene canvas')

	const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
	const quality = createQualityController()
	const pacer = isFollowingDisplay ? createPacer() : null
	const minFrameMs = pacer ? FOLLOWING_MIN_FRAME_MS : MIN_FRAME_MS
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
	let lastRefresh = lastTime
	const clock = container ? null : createSharedClock()
	let elapsed = 0
	let moment: SceneMoment = { age: 0, time: 0 }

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
		const dayFade = clock ? getDayFade(moment.time) : 1
		canvas.style.opacity = String(
			shouldAnimate ? smoothstep(elapsed / REVEAL_SECONDS) * dayFade : 1,
		)
	}

	const getMoment = (frameTime?: number): SceneMoment =>
		shouldAnimate
			? { age: elapsed, time: clock?.getSeconds(frameTime) ?? elapsed }
			: { age: stillTime, time: stillTime }

	const drawScene = () => {
		if (!prepared) return
		const { dpr, scene, stage } = prepared
		resetContext({ context, scale: stage.pixelRatio })
		scene.draw({ ...moment, context })
		if (grain && !scene.canvas) {
			resetContext({ context, scale: dpr })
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
		let builtScene: null | Scene = null
		let settledMoment = getMoment()
		const setup = (function* () {
			const scene = yield* createScene({ requestRedraw: drawScene, stage })
			builtScene = scene
			settledMoment = getMoment()
			yield* settleScene({ moment: settledMoment, scene, stillTime })
			return scene
		})()
		let deadline = performance.now() + SETUP_SLICE_MS
		let result = setup.next()
		while (!result.done) {
			if (performance.now() >= deadline) {
				await yieldToMain()
				if (hasCanceled || generation !== setupGeneration) {
					disposeScene(builtScene)
					return
				}
				deadline = performance.now() + SETUP_SLICE_MS
			}
			result = setup.next()
		}

		const scene = result.value
		prepared?.scene.dispose?.()
		prepared = { dpr, scene, stage, steppedTime: settledMoment.time }
		moment = settledMoment
		if (!scene.canvas) {
			canvas.width = Math.round(width * dpr)
			canvas.height = Math.round(height * dpr)
		}
		quality.restart()
		drawScene()
		if (scene.canvas) showSceneCanvas({ canvas: scene.canvas, scene })
		syncAnimation()
	}

	// The new canvas keeps the look of the old one, which effects may have changed.
	const showSceneCanvas = ({
		canvas: nextCanvas,
		scene,
	}: {
		canvas: HTMLCanvasElement
		scene: Scene
	}) => {
		for (const { name, value } of canvas.attributes) {
			if (name !== 'height' && name !== 'width') {
				nextCanvas.setAttribute(name, value)
			}
		}
		// Disposing of a scene loses its context too, but by then it is not shown.
		nextCanvas.addEventListener('webglcontextlost', () => {
			if (prepared?.scene === scene) startSetup()
		})
		canvas.replaceWith(nextCanvas)
		canvas = nextCanvas
	}

	const startSetup = () => {
		prepareScene().catch((error: unknown) => {
			if (hasCanceled) return
			console.error(`Failed to prepare the ${eventId} scene`, error)
			cleanup()
		})
	}

	/** Moves the scene on to the time of a frame, and draws it. */
	const advanceScene = (frameTime: number) => {
		if (!prepared) return
		moment = getMoment(frameTime)
		const { scene, steppedTime } = prepared
		if (scene.step && steppedTime - moment.time > 1) {
			// The day started over, so its moving parts do too.
			prepared.steppedTime = moment.time
			startSetup()
		} else {
			const steps = settleScene({ from: steppedTime, moment, scene, stillTime })
			while (!steps.next().done);
			// A frame can be stamped slightly earlier than the scene was settled.
			prepared.steppedTime = Math.max(steppedTime, moment.time)
		}
		drawScene()
	}

	const renderFrame = (time: number, generation: number) => {
		// Setup can restart the loop mid-frame, leaving an outdated frame queued.
		if (hasCanceled || generation !== animationGeneration) return
		animationFrameId = null
		if (!shouldAnimate || document.hidden) return
		const frameTime = time - lastTime
		const refreshTime = time - lastRefresh
		lastRefresh = time
		const isDue = pacer?.reportRefresh(refreshTime) ?? true
		if (isDue && frameTime >= minFrameMs) {
			const delta = Math.min(frameTime / 1000, MAX_DELTA_SECONDS)
			lastTime = time
			elapsed += delta
			advanceScene(time)
			// A scene that skips refreshes on purpose is not slow.
			if (quality.reportFrame(pacer ? refreshTime : frameTime)) startSetup()
		}
		requestFrame(generation)
	}

	const requestFrame = (generation: number) => {
		animationFrameId = window.requestAnimationFrame((time) =>
			renderFrame(time, generation),
		)
	}

	const stopAnimation = () => {
		animationGeneration += 1
		if (animationFrameId === null) return
		window.cancelAnimationFrame(animationFrameId)
		animationFrameId = null
	}

	const syncAnimation = () => {
		stopAnimation()
		if (!prepared || !shouldAnimate || !isInView || document.hidden) return
		lastTime = performance.now()
		lastRefresh = lastTime
		pacer?.restart()
		requestFrame(animationGeneration)
	}

	const handleVisibilityChange = () => {
		// Other tabs have moved on, so catch up before this one is seen.
		if (clock && shouldAnimate && !document.hidden) {
			advanceScene(performance.now())
		}
		syncAnimation()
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
		viewObserver?.disconnect()
		window.removeEventListener('resize', handleResize)
		document.removeEventListener('visibilitychange', handleVisibilityChange)
		motionPreference.removeEventListener('change', handleMotionPreferenceChange)
		prepared?.scene.dispose?.()
		prepared = null
		canvas.remove()
	}

	if (container) viewObserver?.observe(container)
	window.addEventListener('resize', handleResize)
	document.addEventListener('visibilitychange', handleVisibilityChange)
	motionPreference.addEventListener('change', handleMotionPreferenceChange)
	startSetup()

	return cleanup
}

// A call, because the scene is assigned inside a generator, which hides it from
// type narrowing.
function disposeScene(scene: null | Scene) {
	scene?.dispose?.()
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

/** Runs a scene up to a moment, so moving parts are already in place. */
function* settleScene({
	from = 0,
	moment: { age, time },
	scene,
	stillTime,
}: {
	from?: number
	moment: SceneMoment
	scene: Scene
	stillTime: number
}): Generator<undefined, void, undefined> {
	if (!scene.step) return
	// Older movement has run its course by the time a scene is worth a picture.
	let current = Math.max(from, time - stillTime)
	const longestStep =
		time - current > MAX_DELTA_SECONDS ? SETTLE_STEP_SECONDS : MAX_DELTA_SECONDS
	while (current < time) {
		const delta = Math.min(longestStep, time - current)
		current = delta < longestStep ? time : current + delta
		scene.step({
			age: Math.max(0, age - (time - current)),
			delta,
			time: current,
		})
		yield
	}
}

function yieldToMain(): Promise<void> {
	return 'scheduler' in window && 'yield' in window.scheduler
		? window.scheduler.yield()
		: new Promise((resolve) => setTimeout(resolve, 0))
}
