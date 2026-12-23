import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	createGlow,
	createHaze,
	createLayer,
	createRandom,
	createVerticalGradient,
	drawGlow,
	lerp,
	pickRandom,
	smoothstep,
	TAU,
} from '../scene-kit/drawing'
import { HALLOWEEN_WOODS, paintHalloweenWood } from './halloween-woods'

type Eyes = {
	blinkPeriod: number
	color: string
	/** Height of each eye compared with its width. */
	openness: number
	opensAt: number
	phase: number
	size: number
	/** The wood that these eyes stand in front of. */
	wood: number
	x: number
	y: number
}

type EyeSpot = readonly [x: number, y: number, wood: number]

const LANTERN_WOOD = 1
const LANTERN_SIZE = 0.8
const LANTERN_CROSSING_SECONDS = 150
/** The lantern is already among the trees when the tab opens. */
const LANTERN_HEAD_START_SECONDS = 40

const EYE_COLORS = ['#ffd45c', '#ffe9a0', '#ff9a4a', '#d8f08a']
const EYE_SIZES = [0, 1.3, 1.9, 2.7]
const EYE_SPOTS: readonly EyeSpot[] = [
	[0.09, 0.72, 2],
	[0.2, 0.845, 3],
	[0.33, 0.69, 1],
	[0.46, 0.83, 3],
	[0.575, 0.7, 2],
	[0.7, 0.86, 3],
	[0.8, 0.69, 1],
	[0.925, 0.76, 3],
	[0.94, 0.33, 3],
	[0.06, 0.4, 2],
]
const COMPACT_EYE_SPOTS: readonly EyeSpot[] = [
	[0.14, 0.905, 2],
	[0.42, 0.94, 3],
	[0.68, 0.9, 1],
	[0.88, 0.95, 3],
]

/** Halloween: something with a lantern. */
export function* createHalloweenScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, width } = stage
	const glows = {
		core: createGlow('#ffd9a0', 1.6),
		flame: createGlow('#ffb765', 0.9),
		lamp: createGlow('#ffa24a', 0.75),
	}
	const backdrop = bakeBackdrop(stage)
	yield
	const haze = createHaze()
	yield
	const woods: HTMLCanvasElement[] = []
	for (const index of HALLOWEEN_WOODS.keys()) {
		const { canvas, context } = createLayer({
			height: height * stage.pixelRatio,
			width: width * stage.pixelRatio,
		})
		context.scale(stage.pixelRatio, stage.pixelRatio)
		yield* paintHalloweenWood({ context, index, stage })
		woods.push(canvas)
	}
	const eyes = createEyes(stage)

	return {
		draw: ({ context, time }) => {
			context.drawImage(backdrop, 0, 0, width, height)
			for (const [index, wood] of woods.entries()) {
				context.globalAlpha = 1
				context.drawImage(wood, 0, 0, width, height)
				// Nothing drifts in front of the nearest trees.
				if (index < woods.length - 1) {
					drawFog({ context, haze, index, stage, time })
				}
				if (index === LANTERN_WOOD) {
					drawLantern({ context, glows, stage, time })
				}
				for (const pair of eyes) {
					if (pair.wood === index) {
						drawEyes({ context, eyes: pair, glow: glows.lamp, time })
					}
				}
			}
		},
	}
}

function bakeBackdrop(stage: SceneStage): HTMLCanvasElement {
	const { height, width } = stage
	return bakeLayer({
		paint: (context) => {
			context.fillStyle = createVerticalGradient({
				bottom: height,
				context,
				stops: [
					[0, '#10161d'],
					[0.45, '#24303a'],
					[0.76, '#4a5b64'],
					[1, '#1a2228'],
				],
				top: 0,
			})
			context.fillRect(0, 0, width, height)
			drawGlow(context, createGlow('#7f93a6', 0.5), {
				alpha: 0.35,
				radius: height * 0.7,
				x: width * 0.62,
				y: height * 0.66,
			})
		},
		stage,
	})
}

function createEyes({ height, isCompact, unit, width }: SceneStage): Eyes[] {
	const random = createRandom(71)
	return (isCompact ? COMPACT_EYE_SPOTS : EYE_SPOTS).map(([x, y, wood]) => {
		// The order of these random numbers decides the picture.
		const opensAt = 1.5 + random() * 9
		const phase = random() * 20
		const blinkPeriod = 4 + random() * 6
		const color = pickRandom(random, EYE_COLORS)
		const openness = 0.6 + random() * 0.5
		return {
			blinkPeriod,
			color,
			openness,
			opensAt,
			phase,
			size: EYE_SIZES[wood] * unit,
			wood,
			x: x * width,
			y: y * height,
		}
	})
}

function drawEyes({
	context,
	eyes,
	glow,
	time,
}: {
	context: CanvasRenderingContext2D
	eyes: Eyes
	glow: HTMLCanvasElement
	time: number
}) {
	const { blinkPeriod, color, openness, opensAt, phase, size, x, y } = eyes
	if (time < opensAt) return
	const sinceBlink = (time + phase) % blinkPeriod
	const blink = sinceBlink < 0.22 ? Math.abs(sinceBlink - 0.11) / 0.11 : 1
	const opened = smoothstep((time - opensAt) / 0.5) * blink
	if (opened < 0.04) return

	const glance = Math.sin(time * 0.35 + phase) * size * 0.35
	context.globalCompositeOperation = 'lighter'
	for (const side of [-1, 1]) {
		drawGlow(context, glow, {
			alpha: 0.3 * opened,
			radius: size * 4,
			x: x + side * size * 1.9 + glance,
			y,
		})
	}
	context.globalCompositeOperation = 'source-over'
	context.globalAlpha = 1
	context.fillStyle = color
	for (const side of [-1, 1]) {
		context.beginPath()
		context.ellipse(
			x + side * size * 1.9 + glance,
			y,
			size,
			size * openness * opened,
			side * 0.12,
			0,
			TAU,
		)
		context.fill()
	}
}

function drawFog({
	context,
	haze,
	index,
	stage: { height, isCompact, unit, width },
	time,
}: {
	context: CanvasRenderingContext2D
	haze: HTMLCanvasElement
	index: number
	stage: SceneStage
	time: number
}) {
	context.globalAlpha = 0.2 - index * 0.025
	for (let bank = 0; bank < 2; bank += 1) {
		context.drawImage(
			haze,
			width * (((bank * 0.75 + time * 0.006 * (index + 1)) % 1.8) - 0.85),
			height * (isCompact ? 0.87 : 0.66) + index * 16 * unit,
			width * 0.9,
			170 * unit,
		)
	}
}

/** Only a light. Nobody seems to be holding it. */
function drawLantern({
	context,
	glows,
	stage: { height, isCompact, unit, width },
	time,
}: {
	context: CanvasRenderingContext2D
	glows: Record<'core' | 'flame' | 'lamp', HTMLCanvasElement>
	stage: SceneStage
	time: number
}) {
	const crossing =
		((time + LANTERN_HEAD_START_SECONDS) / LANTERN_CROSSING_SECONDS) % 1
	const size = LANTERN_SIZE * unit
	const x = lerp(-0.08, 1.08, crossing) * width
	const y =
		height * (isCompact ? 0.915 : 0.755) +
		(Math.sin(time * 0.32) * 7 + Math.sin(time * 0.13 + 2) * 9) * unit
	const flicker = 0.92 + 0.08 * Math.sin(time * 8) * Math.sin(time * 3.3)

	context.globalCompositeOperation = 'lighter'
	for (const { alpha, glow, radius } of [
		{ alpha: 0.42, glow: glows.lamp, radius: 330 },
		{ alpha: 0.5, glow: glows.lamp, radius: 120 },
		{ alpha: 0.75, glow: glows.flame, radius: 34 },
		{ alpha: 1, glow: glows.core, radius: 9 },
	]) {
		drawGlow(context, glow, {
			alpha: alpha * flicker,
			radius: radius * size,
			x,
			y,
		})
	}
	context.globalCompositeOperation = 'source-over'
}
