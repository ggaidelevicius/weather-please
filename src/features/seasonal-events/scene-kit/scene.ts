import { clamp } from './drawing'

export type CreateScene = (params: {
	/** Repaints now, for a change that should show even while paused. */
	requestRedraw: () => void
	stage: SceneStage
}) => SceneSetup

export type Scene = {
	/**
	 * A canvas that the scene paints itself. It is shown as it is, which saves
	 * copying every frame, so the scene also has to add the film grain.
	 */
	canvas?: HTMLCanvasElement
	dispose?: () => void
	/** Paints one whole frame. The context arrives reset and scaled to stage units. */
	draw: (params: SceneMoment & { context: CanvasRenderingContext2D }) => void
	/** Advances anything that depends on earlier frames. */
	step?: (params: SceneMoment & { delta: number }) => void
}

/** Both are in seconds. */
export type SceneMoment = {
	/** How long this tab has shown the scene. Only for how a scene opens. */
	age: number
	/**
	 * The same in every tab, so that switching between them changes nothing. It
	 * can be any moment of the day when a scene starts.
	 */
	time: number
}

/**
 * Builds a scene in short pieces, so preparing it never holds up the page.
 * Create WebGL canvases after the last `yield`: an abandoned setup is not
 * resumed, and could not dispose of them.
 */
export type SceneSetup = Generator<undefined, Scene, undefined>

export type SceneStage = {
	height: number
	/** One column of tiles, with little room beside or below them. */
	isCompact: boolean
	/** Canvas pixels per stage unit. */
	pixelRatio: number
	/** Scales sizes that should follow the height of the stage. */
	unit: number
	width: number
	/** How many CSS pixels wide a stage unit is. */
	zoom: number
}

const COMPACT_WIDTH = 640
const REFERENCE_WIDTH = 1280
const REFERENCE_HEIGHT = 764

export function createSceneStage({
	dpr,
	viewportHeight,
	viewportWidth,
}: {
	dpr: number
	viewportHeight: number
	viewportWidth: number
}): SceneStage {
	const isCompact = viewportWidth < COMPACT_WIDTH
	// Draw in reference units so large screens keep the same composition.
	const zoom = isCompact
		? 1
		: clamp(
				Math.min(
					viewportWidth / REFERENCE_WIDTH,
					viewportHeight / REFERENCE_HEIGHT,
				),
				0.75,
				3,
			)
	const height = viewportHeight / zoom
	return {
		height,
		isCompact,
		pixelRatio: dpr * zoom,
		unit: isCompact ? 0.66 : height / REFERENCE_HEIGHT,
		width: viewportWidth / zoom,
		zoom,
	}
}
