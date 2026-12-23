import type { SceneStage } from '../scene-kit/scene'

import { createLayer, type Layer } from '../scene-kit/drawing'

/** A layer in stage units that can be painted in pieces, between yields. */
export function createSeasonLayer({
	height,
	pixelRatio,
	width,
}: Pick<SceneStage, 'height' | 'pixelRatio' | 'width'>): Layer {
	const layer = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	layer.context.scale(pixelRatio, pixelRatio)
	return layer
}
