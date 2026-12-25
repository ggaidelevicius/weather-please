import type { DailyArtId } from '../model/daily-art'

import { createDailyArtCanvas } from './daily-art-canvas'
import { DAILY_ART_START_SECONDS } from './launch-daily-art'

const PASSES = 4

type PreviewParams = {
	canvas: HTMLCanvasElement
	day: number
	id: DailyArtId
	signal: AbortSignal
	vividness: number
}

let queue: Promise<void> = Promise.resolve()

/**
 * Paints a small picture of a style. Previews wait in line, because browsers
 * allow only a few graphics contexts at a time.
 */
export const paintDailyArtPreview = (
	params: Readonly<PreviewParams>,
): Promise<void> => {
	queue = queue
		.then(() => paint(params))
		.catch((error: unknown) => {
			console.error('Failed to paint a daily art preview', error)
		})
	return queue
}

const paint = async ({
	canvas,
	day,
	id,
	signal,
	vividness,
}: Readonly<PreviewParams>) => {
	if (signal.aborted) return
	// Lets the settings respond between previews.
	await new Promise((resolve) => setTimeout(resolve, 0))
	if (signal.aborted) return
	const art = createDailyArtCanvas({ day, id })
	if (!art) return
	let picture: HTMLCanvasElement | null = null
	for (let pass = 0; pass < PASSES; pass++) {
		picture = art.render({
			height: canvas.height,
			pass,
			time: DAILY_ART_START_SECONDS,
			vividness,
			width: canvas.width,
		})
	}
	if (picture) canvas.getContext('2d')?.drawImage(picture, 0, 0)
	art.dispose()
}
