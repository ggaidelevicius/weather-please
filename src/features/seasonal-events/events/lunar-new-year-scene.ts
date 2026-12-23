import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	createGlow,
	createRandom,
	drawGlow,
	smoothstep,
	TAU,
} from '../scene-kit/drawing'
import { createWater } from '../scene-kit/water'
import { createFarBank, type TownLight } from './lunar-new-year-far-bank'
import {
	createLanternSprite,
	createLanternStrings,
	drawLanternString,
} from './lunar-new-year-lanterns'

type ConfettiPiece = {
	phase: number
	size: number
	/** Where it starts, as fractions of the stage. */
	x: number
	y: number
}

const SEED = 33
const CONFETTI_COUNT = 22
const WATER_ROUGHNESS = 0.9
const WATER_TINT = [0.04, 0.03, 0.06, 0.12] as const

/** Red lanterns light one by one above a canal, across from an old town. */
export function* createLunarNewYearScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, width } = stage
	const shore = height * (isCompact ? 0.955 : 0.832)
	const random = createRandom(SEED)
	const redGlow = createGlow('#ff5a35', 0.8)
	const amberGlow = createGlow('#ffb057', 0.9)
	const lantern = createLanternSprite()
	yield

	const { canvas: farBank, lights } = yield* createFarBank({
		random,
		shore,
		stage,
	})
	yield

	const strings = createLanternStrings({ random, stage })
	const confetti = createConfetti(random)
	const water = createWater({ stage })

	return {
		dispose: () => water.dispose(),
		draw: ({ context, time }) => {
			context.drawImage(farBank, 0, 0, width, height)
			drawTownLights({ amberGlow, context, lights, redGlow, time })
			water.draw({
				context,
				horizon: shore + 1,
				roughness: WATER_ROUGHNESS,
				time,
				tint: WATER_TINT,
			})
			for (const string of strings) {
				drawLanternString({
					amberGlow,
					context,
					lantern,
					redGlow,
					stage,
					string,
					time,
				})
			}
			drawConfetti({ confetti, context, height, time, width })
		},
	}
}

function createConfetti(random: () => number): ConfettiPiece[] {
	return Array.from({ length: CONFETTI_COUNT }, () => {
		const x = random()
		const y = random()
		const size = 0.5 + random()
		const phase = random() * TAU
		return { phase, size, x, y }
	})
}

function drawConfetti({
	confetti,
	context,
	height,
	time,
	width,
}: {
	confetti: readonly ConfettiPiece[]
	context: CanvasRenderingContext2D
	height: number
	time: number
	width: number
}) {
	context.globalAlpha = 0.8
	for (const { phase, size, x, y } of confetti) {
		const fall = (y + time * 0.012 * size) % 1
		const drift = x + Math.sin(time * 0.3 + phase) * 0.012
		context.fillStyle = phase > 3 ? '#b8332a' : '#7c1f24'
		context.save()
		context.translate(
			(((drift % 1) + 1) % 1) * width,
			fall * (height + 20) - 10,
		)
		context.rotate(time * 0.5 * size + phase)
		// Each piece looks thinner as it turns edge-on.
		context.fillRect(
			-1.8 * size,
			-1,
			3.6 * size,
			1.9 * Math.abs(Math.sin(time * size + phase)) + 0.4,
		)
		context.restore()
	}
	context.globalAlpha = 1
}

function drawTownLights({
	amberGlow,
	context,
	lights,
	redGlow,
	time,
}: {
	amberGlow: HTMLCanvasElement
	context: CanvasRenderingContext2D
	lights: readonly TownLight[]
	redGlow: HTMLCanvasElement
	time: number
}) {
	const brightness = smoothstep((time - 0.2) / 2)
	context.globalCompositeOperation = 'lighter'
	for (const { kind, radius, x, y } of lights) {
		if (kind === 'window') {
			drawGlow(context, amberGlow, { alpha: 0.16 * brightness, radius, x, y })
			continue
		}
		drawGlow(context, redGlow, {
			alpha: 0.3 * brightness,
			radius: radius * 3.2,
			x,
			y,
		})
		context.globalAlpha = brightness * 0.85
		context.fillStyle = '#e8602c'
		context.beginPath()
		context.ellipse(x, y, radius * 0.44, radius * 0.38, 0, 0, TAU)
		context.fill()
		drawGlow(context, amberGlow, {
			alpha: 0.5 * brightness,
			radius: radius * 0.55,
			x,
			y,
		})
	}
	context.globalCompositeOperation = 'source-over'
	context.globalAlpha = 1
}
