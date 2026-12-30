import { describe, expect, it } from 'vitest'

import { createSceneStage } from '../scene'

describe('scene stage', () => {
	it.each([
		[1280, 764],
		[2560, 1528],
	])('keeps one composition at %s by %s', (viewportWidth, viewportHeight) => {
		const stage = createSceneStage({ dpr: 1, viewportHeight, viewportWidth })
		expect([stage.width, stage.height, stage.unit]).toEqual([1280, 764, 1])
		expect(stage.width * stage.pixelRatio).toBe(viewportWidth)
	})

	it('draws narrow windows at their own size', () => {
		expect(
			createSceneStage({ dpr: 2, viewportHeight: 844, viewportWidth: 390 }),
		).toEqual({
			height: 844,
			isCompact: true,
			pixelRatio: 2,
			unit: 0.66,
			width: 390,
			zoom: 1,
		})
	})
})
