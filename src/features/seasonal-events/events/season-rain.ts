import type { SceneStage } from '../scene-kit/scene'
import type { SeasonTreePlacement } from './season-tree'

import {
	createCloudTexture,
	createHaze,
	createLayer,
	createRandom,
	createVerticalGradient,
	lerp,
	smoothstep,
	TAU,
} from '../scene-kit/drawing'

export type Puddle = {
	radiusX: number
	radiusY: number
	x: number
	y: number
}

type Drop = {
	/** Nearer drops are longer, faster, and brighter. */
	nearness: number
	x: number
	y: number
}

type Ripple = { phase: number; puddle: Puddle; x: number; y: number }

const CLOUD_WIDTH = 640
const CLOUD_HEIGHT = 360
const VEIL_WIDTH = 320
const VEIL_HEIGHT = 180
const VEIL_BOTTOM = 160
const PUDDLE_POINTS = 48
const RIPPLE_COUNT = 22
const LANTERN_DROP_COUNT = 34
const MIST_COUNT = 5

export function createPuddles({
	height,
	isCompact,
	unit,
	width,
}: SceneStage): Puddle[] {
	if (isCompact) {
		return [
			{
				radiusX: 56 * unit,
				radiusY: 6 * unit,
				x: width * 0.24,
				y: height * 0.975,
			},
		]
	}
	return [
		{
			radiusX: 120 * unit,
			radiusY: 9 * unit,
			x: width * 0.2,
			y: height * 0.955,
		},
		{
			radiusX: 74 * unit,
			radiusY: 5 * unit,
			x: width * 0.47,
			y: height * 0.93,
		},
		{
			radiusX: 104 * unit,
			radiusY: 9 * unit,
			x: width * 0.63,
			y: height * 0.972,
		},
		{
			radiusX: 52 * unit,
			radiusY: 6 * unit,
			x: width * 0.955,
			y: height * 0.965,
		},
	]
}

/** Rain, the rings it makes in the puddles, and the mist it hangs in. */
export function* createRain({
	puddles,
	stage,
	tree,
}: {
	puddles: readonly Puddle[]
	stage: SceneStage
	tree: SeasonTreePlacement
}): Generator<
	undefined,
	(params: { context: CanvasRenderingContext2D; time: number }) => void,
	undefined
> {
	const random = createRandom(12)
	const drops = Array.from({ length: stage.isCompact ? 90 : 190 }, () => {
		const x = random()
		const y = random()
		const nearness = 0.35 + random() ** 1.6 * 0.9
		return { nearness, x, y }
	})
	const ripples = Array.from({ length: RIPPLE_COUNT }, (_, index) => {
		const x = random()
		const y = random()
		const phase = random()
		return { phase, puddle: puddles[index % puddles.length], x, y }
	})
	const haze = createHaze()
	yield

	return ({ context, time }) => {
		for (const ripple of ripples) {
			drawRipple({ context, ripple, time, unit: stage.unit })
		}
		drawMist({ context, haze, stage, time })
		// Fine, soft rain. It mostly shows against the pale horizon and in the
		// lantern light.
		context.lineWidth = 0.7
		context.strokeStyle = '#c3cfd0'
		for (const drop of drops) drawDrop({ context, drop, stage, time })
		drawLanternDrops({ context, time, tree, unit: stage.unit })
		context.globalAlpha = 1
	}
}

/** Standing water in the dips, holding the last of the sky. */
export function paintPuddle({
	context,
	puddle,
	random,
	unit,
}: {
	context: CanvasRenderingContext2D
	puddle: Puddle
	random: () => number
	unit: number
}): void {
	const { radiusX, radiusY, x, y } = puddle
	const getEdge = (angle: number) => {
		const wobble =
			1 + 0.1 * Math.sin(angle * 3 + x) + 0.07 * Math.sin(angle * 5 + y)
		return {
			x: Math.cos(angle) * radiusX * wobble,
			y: Math.sin(angle) * radiusY * wobble,
		}
	}
	context.save()
	context.translate(x, y)
	context.beginPath()
	for (let index = 0; index <= PUDDLE_POINTS; index += 1) {
		const edge = getEdge((index / PUDDLE_POINTS) * TAU)
		context.lineTo(edge.x, edge.y)
	}
	context.closePath()
	context.fillStyle = createVerticalGradient({
		bottom: radiusY,
		context,
		stops: [
			[0, '#25302f'],
			[0.35, '#5a6869'],
			[0.7, '#465457'],
			[1, '#182123'],
		],
		top: -radiusY,
	})
	context.globalAlpha = 0.8
	context.fill()
	context.globalAlpha = 1

	// Grass leans in over the edge.
	const bladeCount = radiusX * 2.6
	context.strokeStyle = '#121a17'
	context.lineWidth = 0.9
	for (let index = 0; index < bladeCount; index += 1) {
		const edge = getEdge((index / bladeCount) * TAU)
		const bladeX = edge.x
		const bladeY = edge.y + 1
		context.beginPath()
		context.moveTo(bladeX, bladeY)
		context.lineTo(
			bladeX + (random() - 0.4) * 4,
			bladeY - (2 + random() * 5) * unit,
		)
		context.stroke()
	}
	context.restore()
}

/** A low lid of cloud, and rain already falling further off. */
export function* paintRainClouds({
	context,
	stage,
}: {
	context: CanvasRenderingContext2D
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const { height, unit, width } = stage
	const paleCloud = createCloudTexture({
		cells: 4,
		color: '#73848a',
		cut: 0.34,
		gain: 1.7,
		isRound: false,
		seed: 31,
		size: 320,
	})
	yield
	const darkCloud = createCloudTexture({
		cells: 5,
		color: '#0a0e12',
		cut: 0.38,
		gain: 1.8,
		isRound: false,
		seed: 58,
		size: 320,
	})
	yield
	const clouds = createLayer({ height: CLOUD_HEIGHT, width: CLOUD_WIDTH })
	clouds.context.globalAlpha = 0.26
	clouds.context.drawImage(paleCloud, 0, 0, CLOUD_WIDTH, CLOUD_HEIGHT)
	clouds.context.globalAlpha = 0.6
	clouds.context.drawImage(darkCloud, 0, 0, CLOUD_WIDTH, CLOUD_HEIGHT)
	clouds.context.globalAlpha = 1
	clouds.context.globalCompositeOperation = 'destination-in'
	clouds.context.fillStyle = createVerticalGradient({
		bottom: CLOUD_HEIGHT,
		context: clouds.context,
		stops: [
			[0, '#000'],
			[0.5, 'rgba(0,0,0,.85)'],
			[1, 'rgba(0,0,0,0)'],
		],
		top: 0,
	})
	clouds.context.fillRect(0, 0, CLOUD_WIDTH, CLOUD_HEIGHT)
	context.drawImage(clouds.canvas, 0, -height * 0.04, width, height * 0.74)
	yield

	const veil = createRainVeil()
	context.imageSmoothingQuality = 'high'
	context.globalAlpha = 0.24
	for (const offset of [-9, -3, 3, 9]) {
		context.drawImage(veil, offset * unit, 0, width, height)
	}
	context.globalAlpha = 1
}

/** Painted on a small layer first, so the soft edges stay smooth. */
function createRainVeil(): HTMLCanvasElement {
	const random = createRandom(6)
	const { canvas, context } = createLayer({
		height: VEIL_HEIGHT,
		width: VEIL_WIDTH,
	})
	for (let index = 0; index < 34; index += 1) {
		const x = 10 + 190 * random()
		const width = 5 + random() * 20
		const top = 84 + random() * 24
		const alpha = 0.1 + random() * 0.14
		context.fillStyle = createVerticalGradient({
			bottom: VEIL_BOTTOM,
			context,
			stops: [
				[0, 'rgba(12,17,20,0)'],
				[0.5, `rgba(12,17,20,${alpha})`],
				[1, 'rgba(12,17,20,.05)'],
			],
			top,
		})
		context.beginPath()
		context.moveTo(x, top)
		context.lineTo(x + width, top)
		context.lineTo(x + width - 12, VEIL_BOTTOM)
		context.lineTo(x - 12, VEIL_BOTTOM)
		context.fill()
	}
	return canvas
}

function drawDrop({
	context,
	drop,
	stage,
	time,
}: {
	context: CanvasRenderingContext2D
	drop: Drop
	stage: SceneStage
	time: number
}) {
	const { height, unit, width } = stage
	const { nearness } = drop
	const fall = (drop.y + time * (0.2 + nearness * 0.13)) % 1
	const length = (9 + nearness * 10) * unit
	const x = ((((drop.x - fall * 0.02) % 1) + 1) % 1) * width
	const y = fall * (height + 40) - 20
	context.globalAlpha =
		0.045 + 0.17 * nearness * Math.exp(-(((y / height - 0.76) / 0.26) ** 2))
	context.beginPath()
	context.moveTo(x, y)
	context.lineTo(x - length * 0.05, y + length)
	context.stroke()
}

/** Drops that catch the light as they pass the lantern. */
function drawLanternDrops({
	context,
	time,
	tree,
	unit,
}: {
	context: CanvasRenderingContext2D
	time: number
	tree: SeasonTreePlacement
	unit: number
}) {
	const lightX = tree.x - 26 * unit
	const lightY = tree.y - 20 * unit
	context.strokeStyle = '#ffd59a'
	for (let index = 0; index < LANTERN_DROP_COUNT; index += 1) {
		const fall = (index * 0.618 + time * (0.42 + (index % 5) * 0.03)) % 1
		const x = lightX + (((index * 0.7548) % 1) * 2 - 1) * 105 * unit
		const y = lightY + lerp(-120, 34, fall) * unit
		const distance = Math.hypot(x - lightX, y - lightY) / (110 * unit)
		if (distance > 1) continue
		context.globalAlpha = 0.6 * (1 - distance) ** 1.4
		context.beginPath()
		context.moveTo(x, y)
		context.lineTo(x - 0.4, y + 9 * unit)
		context.stroke()
	}
}

function drawMist({
	context,
	haze,
	stage,
	time,
}: {
	context: CanvasRenderingContext2D
	haze: HTMLCanvasElement
	stage: SceneStage
	time: number
}) {
	const { height, unit, width } = stage
	context.globalAlpha = 0.16
	for (let index = 0; index < MIST_COUNT; index += 1) {
		context.drawImage(
			haze,
			(((index * 0.33 + time * 0.006) % 1.7) - 0.5) * width,
			height * 0.79 - 90 * unit + (index % 3) * 22 * unit,
			760 * unit,
			170 * unit,
		)
	}
}

function drawRipple({
	context,
	ripple,
	time,
	unit,
}: {
	context: CanvasRenderingContext2D
	ripple: Ripple
	time: number
	unit: number
}) {
	const { puddle } = ripple
	const age = time * 0.32 + ripple.phase
	const progress = age % 1
	// Each new ring lands somewhere else in the puddle.
	const landing = Math.floor(age)
	const x =
		puddle.x +
		(((ripple.x + landing * 0.37) % 1) * 2 - 1) * puddle.radiusX * 0.72
	const y =
		puddle.y +
		(((ripple.y + landing * 0.61) % 1) * 2 - 1) * puddle.radiusY * 0.6
	context.globalAlpha = 0.34 * (1 - progress) * smoothstep(progress * 6)
	context.strokeStyle = '#d4dedb'
	context.lineWidth = 0.8
	context.beginPath()
	context.ellipse(
		x,
		y,
		(2 + progress * 13) * unit,
		(0.6 + progress * 2.6) * unit,
		0,
		0,
		TAU,
	)
	context.stroke()
}
