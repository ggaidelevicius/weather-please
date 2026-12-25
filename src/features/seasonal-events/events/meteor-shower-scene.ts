import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	createGlow,
	createMist,
	createRandom,
	createStars,
	drawGlow,
	drawStars,
	fillBackdrop,
	fillCircle,
} from '../scene-kit/drawing'
import {
	type ConstellationStar,
	METEOR_SHOWERS,
	type MeteorShowerId,
	placeConstellation,
} from './meteor-shower-constellations'
import { createMeteors } from './meteor-shower-meteors'

export type { MeteorShowerId }

const DUST_COUNT = 1100
const BAND_PATCHES = 30

/** The night sky by itself. Now and then, something crosses it. */
export function* createMeteorShowerScene({
	shower: showerId,
	stage,
}: {
	shower: MeteorShowerId
	stage: SceneStage
}): SceneSetup {
	const { height, width } = stage
	const shower = METEOR_SHOWERS[showerId]
	const { radiant, stars: constellation } = placeConstellation({
		shower,
		stage,
	})
	const sky = bakeSky(stage)
	yield
	const stars = createStars({ count: 130, depth: 1, seed: 8 })
	const starGlow = createGlow(shower.color, 1.5)
	const meteors = createMeteors({ radiant, shower, stage })

	return {
		draw: ({ context, time }) => {
			context.drawImage(sky, 0, 0, width, height)
			drawStars({ alpha: 0.6, context, stage, stars, time: time * 0.55 })
			context.globalCompositeOperation = 'lighter'
			drawConstellation({ context, glow: starGlow, stars: constellation, time })
			meteors.draw({ context, time })
		},
	}
}

const bakeSky = (stage: SceneStage) =>
	bakeLayer({
		paint: (context) => {
			const { height, width } = stage
			const random = createRandom(66)
			fillBackdrop({
				context,
				stage,
				stops: [
					[0, '#090b12'],
					[0.55, '#0c1019'],
					[1, '#121926'],
				],
			})
			paintMilkyWay({ context, random, stage })
			for (let index = 0; index < DUST_COUNT; index += 1) {
				context.globalAlpha = 0.05 + random() ** 3 * 0.3
				context.fillStyle = random() > 0.8 ? '#ffe9d2' : '#cfd9f2'
				const size = 0.5 + random() * 0.5
				context.fillRect(random() * width, random() * height, size, size)
			}
		},
		stage,
	})

function drawConstellation({
	context,
	glow,
	stars,
	time,
}: {
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	stars: readonly ConstellationStar[]
	time: number
}) {
	for (const [index, { color, size, x, y }] of stars.entries()) {
		const twinkle = 0.86 + 0.14 * Math.sin(time * 0.5 + index * 2)
		drawGlow(context, glow, { alpha: 0.2 * twinkle, radius: size * 4.6, x, y })
		context.globalAlpha = 0.62 * twinkle
		context.fillStyle = color
		fillCircle(context, x, y, size * 0.6)
	}
}

/** A faint slanted band of light, with darker dust through the middle. */
function paintMilkyWay({
	context,
	random,
	stage: { height, unit, width },
}: {
	context: CanvasRenderingContext2D
	random: () => number
	stage: SceneStage
}) {
	const light = createMist({ color: '#5d6c92', seed: 12 })
	const dust = createMist({ color: '#090b12', seed: 29 })
	context.save()
	context.translate(width * 0.36, height * 0.5)
	context.rotate(-0.62)
	for (let index = 0; index < BAND_PATCHES; index += 1) {
		const along = (index / (BAND_PATCHES - 1) - 0.5) * width * 1.5
		const size = (300 + random() * 260) * unit
		const x = along - size / 2
		const lightY = (random() - 0.5) * 120 * unit - size * 0.22
		context.globalAlpha = 0.055
		context.drawImage(light, x, lightY, size, size * 0.44)
		if (index % 3 !== 0) continue
		const dustY = (random() - 0.5) * 50 * unit - size * 0.08
		context.globalAlpha = 0.13
		context.drawImage(dust, x, dustY, size, size * 0.16)
	}
	context.restore()
}
