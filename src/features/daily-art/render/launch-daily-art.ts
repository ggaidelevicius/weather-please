import type {
	SceneSetup,
	SceneStage,
} from '../../seasonal-events/scene-kit/scene'
import type { DailyArtId } from '../model/daily-art'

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

/** Shows the day's picture behind the dashboard. */
export const launchDailyArt = ({
	day,
	id,
	vividness: initialVividness,
}: Readonly<{
	day: number
	id: DailyArtId
	vividness: number
}>): DailyArtBackground => {
	let vividness = initialVividness
	let redraw = () => {}
	const dispose = launchScene({
		createScene: ({ requestRedraw, stage }) => {
			redraw = requestRedraw
			return createDailyArtScene({
				day,
				getVividness: () => vividness,
				id,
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
	day,
	getVividness,
	id,
	stage,
}: Readonly<{
	day: number
	getVividness: () => number
	id: DailyArtId
	stage: SceneStage
}>): SceneSetup {
	yield
	const art = createDailyArtCanvas({ day, id })
	if (!art) throw new Error('WebGL 2 is unavailable for daily art')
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
		dispose: art.dispose,
		draw: ({ context, time }) => {
			if (shouldDraw({ time })) {
				const vividness = getVividness()
				drawnAt = time
				drawnVividness = vividness
				canvas = art.render({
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
