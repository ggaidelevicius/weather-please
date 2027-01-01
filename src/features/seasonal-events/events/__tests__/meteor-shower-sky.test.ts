import { afterEach, describe, expect, it, vi } from 'vitest'

import { SeasonalEventId } from '../../core/types'
import { mockCanvasContext } from '../../scene-kit/__tests__/scene-test-kit'
import { createSceneStage } from '../../scene-kit/scene'
import {
	METEOR_SHOWERS,
	type MeteorShowerId,
	placeConstellation,
} from '../meteor-shower-constellations'
import { createMeteorShowerSky, placeMilkyWay } from '../meteor-shower-sky'

const stage = createSceneStage({
	dpr: 1,
	viewportHeight: 764,
	viewportWidth: 1280,
})

/** How far the radiant is from the band, and which side the band is on. */
const findMilkyWay = (id: MeteorShowerId) => {
	const shower = METEOR_SHOWERS[id]
	const radiant = { x: 100, y: 100 }
	const band = placeMilkyWay({ degreeSize: 1, radiant, shower })
	return {
		degrees: Math.hypot(band.x - radiant.x, band.y - radiant.y),
		isToTheLeft: band.x < radiant.x,
	}
}

/** The opacity of everything drawn while the sky is built, and in one frame. */
const drawSky = (id: MeteorShowerId) => {
	const context = mockCanvasContext()
	const alphas: number[] = []
	const positions: number[] = []
	context.drawImage.mockImplementation((_image, x: number) => {
		alphas.push(context.globalAlpha)
		positions.push(x)
	})
	const shower = METEOR_SHOWERS[id]
	const constellation = placeConstellation({ shower, stage })
	const setup = createMeteorShowerSky({ constellation, shower, stage })
	let result = setup.next()
	while (!result.done) result = setup.next()
	const baked = alphas.splice(0)
	context.globalAlpha = 1
	result.value.draw({
		context: document.createElement('canvas').getContext('2d')!,
		time: 20,
	})
	// Each star in the constellation is a glow, and then its bright center.
	const landmarkStart = alphas.length - constellation.stars.length * 2
	return {
		field: [
			...baked.slice(-1000),
			// The first picture is the finished sky.
			...alphas.slice(1, landmarkStart),
		],
		landmarks: alphas.slice(landmarkStart).filter((_, index) => index % 2),
		positions: positions.slice(0, baked.length),
	}
}

afterEach(() => {
	vi.restoreAllMocks()
})

describe('placeMilkyWay', () => {
	it('runs through Perseus', () => {
		expect(findMilkyWay(SeasonalEventId.Perseids).degrees).toBeLessThan(2)
	})

	it('passes east of Lyra and west of Gemini', () => {
		expect(findMilkyWay(SeasonalEventId.Lyrids).isToTheLeft).toBe(true)
		expect(findMilkyWay(SeasonalEventId.Geminids).isToTheLeft).toBe(false)
	})

	it('stays far from Aquarius', () => {
		expect(findMilkyWay(SeasonalEventId.EtaAquariids).degrees).toBeGreaterThan(
			40,
		)
	})
})

describe('createMeteorShowerSky', () => {
	it.each(Object.keys(METEOR_SHOWERS) as MeteorShowerId[])(
		'keeps other stars fainter than the constellation of the %s',
		(id) => {
			const { field, landmarks } = drawSky(id)
			expect(landmarks).toHaveLength(METEOR_SHOWERS[id].stars.length)
			expect(Math.max(...field)).toBeLessThan(Math.min(...landmarks))
		},
	)

	it('draws the same sky every time, and a different one for each shower', () => {
		const first = drawSky(SeasonalEventId.Leonids).positions
		expect(drawSky(SeasonalEventId.Leonids).positions).toEqual(first)
		expect(drawSky(SeasonalEventId.Orionids).positions).not.toEqual(first)
	})
})
