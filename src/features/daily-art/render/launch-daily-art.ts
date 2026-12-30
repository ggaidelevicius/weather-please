import type {
	SceneSetup,
	SceneStage,
} from '../../seasonal-events/scene-kit/scene'
import type { DailyArt } from '../model/daily-art'

import { SEASONAL_BACKGROUND_DAILY_ART } from '../../seasonal-events/core/types'
import { launchScene } from '../../seasonal-events/scene-kit/launch-scene'
import { createDailyArtCanvas } from './daily-art-canvas'

// The first seconds of some styles are still settling into place.
export const DAILY_ART_START_SECONDS = 60

const REDRAW_SECONDS = 1 / 31
const MAX_PIXELS = 3_200_000

export type DailyArtBackground = {
	dispose: () => void
	/** Recolours the picture in place, even while it is paused. */
	setVividness: (vividness: number) => void
}

/** Shows the day's picture behind the dashboard, or inside a container. */
export const launchDailyArt = ({
	art,
	container,
	vividness: initialVividness,
}: Readonly<{
	art: DailyArt
	container?: HTMLElement
	vividness: number
}>): DailyArtBackground => {
	let vividness = initialVividness
	let redraw = () => {}
	const dispose = launchScene({
		container,
		createScene: ({ requestRedraw, stage }) => {
			redraw = requestRedraw
			return createDailyArtScene({
				art,
				getVividness: () => vividness,
				stage,
			})
		},
		eventId: SEASONAL_BACKGROUND_DAILY_ART,
		maxPixels: MAX_PIXELS,
		stillTime: 0,
	})

	return {
		dispose,
		setVividness: (nextVividness) => {
			if (nextVividness === vividness) return
			vividness = nextVividness
			redraw()
		},
	}
}

function* createDailyArtScene({
	art,
	getVividness,
	stage,
}: Readonly<{
	art: DailyArt
	getVividness: () => number
	stage: SceneStage
}>): SceneSetup {
	yield
	const artCanvas = createDailyArtCanvas(art)
	if (!artCanvas) throw new Error('WebGL 2 is unavailable for daily art')
	const height = Math.round(stage.height * stage.pixelRatio)
	const width = Math.round(stage.width * stage.pixelRatio)
	let canvas: HTMLCanvasElement | null = null
	let drawnAt = Number.NEGATIVE_INFINITY
	let drawnVividness = Number.NaN

	const shouldDraw = ({ time }: Readonly<{ time: number }>) =>
		time - drawnAt >= REDRAW_SECONDS ||
		time < drawnAt ||
		getVividness() !== drawnVividness

	return {
		dispose: artCanvas.dispose,
		draw: ({ context, time }) => {
			if (shouldDraw({ time })) {
				const vividness = getVividness()
				drawnAt = time
				drawnVividness = vividness
				canvas = artCanvas.render({
					height,
					time: DAILY_ART_START_SECONDS + time,
					vividness,
					width,
				})
			}
			if (canvas) context.drawImage(canvas, 0, 0, stage.width, stage.height)
		},
		shouldDraw,
	}
}
