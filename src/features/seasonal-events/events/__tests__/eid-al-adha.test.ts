import { afterEach, describe, expect, it, vi } from 'vitest'

import { mockCanvasContext } from '../../scene-kit/__tests__/scene-test-kit'
import { createSceneStage } from '../../scene-kit/scene'
import { createEidAlAdhaScene } from '../eid-al-adha-scene'

const DAY_SECONDS = 86_400

afterEach(() => vi.restoreAllMocks())

describe('the moonlight on the wall', () => {
	it('stays close to where it starts, all day long', () => {
		const { translate } = mockCanvasContext()
		const stage = createSceneStage({
			dpr: 1,
			viewportHeight: 800,
			viewportWidth: 1280,
		})
		const setup = createEidAlAdhaScene({ stage })
		let result = setup.next()
		while (!result.done) result = setup.next()
		const scene = result.value

		for (let time = 0; time <= DAY_SECONDS; time += 600) {
			translate.mockClear()
			scene.draw({
				age: 20,
				context: document.createElement('canvas').getContext('2d')!,
				time,
			})
			const nearWindow = Number(translate.mock.calls[0]?.[0])
			expect(
				Math.abs(nearWindow - stage.width * 0.79) / stage.unit,
			).toBeLessThanOrEqual(24)
		}
	})
})
