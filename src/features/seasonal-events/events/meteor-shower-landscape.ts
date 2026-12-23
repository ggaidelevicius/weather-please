import type { SceneStage } from '../scene-kit/scene'

import {
	bakeRimLitLayer,
	createCloudTexture,
	createLayer,
	createRandom,
	createVerticalGradient,
	fillCircle,
	fillRidge,
	getHillNoise,
	type Layer,
} from '../scene-kit/drawing'
import {
	drawTelescope,
	drawWatcher,
	type Watcher,
} from './meteor-shower-watchers'

export type Jetty = {
	deckY: number
	endX: number
	scale: number
	/** Where its posts meet the lake. */
	waterY: number
}

type PaintSteps = Generator<undefined, HTMLCanvasElement, undefined>

const SKY_SEED = 77
const FOREST_SEED = 5
const JETTY_SEED = 88

const FIR = '#14212d'
const NEAR_FIR = '#080c12'
const NEAR_FIR_LIGHT = '#0a1017'
const SILHOUETTE = '#05070c'
const WATCHER_RIM = 'rgba(172,200,240,.62)'
const TELESCOPE_RIM = '#b4cdf0'

// Long setup loops pause after this many items.
const STARS_PER_SLICE = 300
const FIRS_PER_SLICE = 12

// Offsets and sizes are relative to the size of one adult.
const WATCHERS: readonly (Watcher & { offset: number; size: number })[] = [
	{
		hair: 'short',
		leaningArm: -1,
		nod: 0.05,
		offset: -0.5,
		size: 1.04,
		tilt: 0.04,
	},
	{ hair: 'long', nod: -0.2, offset: 0.46, size: 0.96, tilt: -0.03 },
	{ hair: 'bob', nod: 0.12, offset: 0.06, size: 0.64, tilt: 0.13 },
]

export function* paintForest({
	shoreY,
	stage,
}: {
	shoreY: number
	stage: SceneStage
}): PaintSteps {
	const { height, unit, width } = stage
	const random = createRandom(FOREST_SEED)
	const { canvas, context } = createStageLayer(stage)
	const getMiddleY = (x: number) =>
		shoreY - 13 * unit - Math.max(0, getHillNoise(x, 0.9, 2)) * 30 * unit

	fillRidge({
		context,
		fill: createVerticalGradient({
			bottom: shoreY,
			context,
			stops: [
				[0, '#1b2b3a'],
				[1, '#24384a'],
			],
			top: shoreY - 100 * unit,
		}),
		getY: (x) =>
			shoreY -
			34 * unit -
			Math.max(0, getHillNoise(x, 0.6, 13) + 0.35) * 62 * unit -
			Math.abs(getHillNoise(x, 3, 4)) * 9 * unit,
		stage,
		step: 3,
	})
	fillRidge({ context, fill: FIR, getY: getMiddleY, stage, step: 3 })
	yield

	let count = 0
	for (let x = 0; x < width; x += (3 + random() * 5) * unit) {
		count += 1
		if (count % FIRS_PER_SLICE === 0) yield
		const firHeight = (9 + random() * 10) * unit
		drawFir({
			color: FIR,
			context,
			height: firHeight,
			random,
			unit,
			x,
			y: getMiddleY(x) + 3 * unit,
		})
	}
	yield

	fillRidge({
		context,
		fill: NEAR_FIR,
		getY: (x) =>
			shoreY - 5 * unit - Math.max(0, getHillNoise(x, 1.1, 21)) * 13 * unit,
		stage,
		step: 3,
	})
	for (let x = -10; x < width + 10; x += (5 + random() * 11) * unit) {
		count += 1
		if (count % FIRS_PER_SLICE === 0) yield
		// The trees grow taller towards both sides, and most of all on the right.
		const edge = Math.abs(x / width - 0.5) * 2
		const extraHeight = edge ** 2.4 * (x < width / 2 ? 34 : 58)
		const firHeight =
			(14 + random() * 17 + extraHeight * (0.5 + random() * 0.6)) * unit
		const color = random() > 0.5 ? NEAR_FIR : NEAR_FIR_LIGHT
		drawFir({
			color,
			context,
			height: firHeight,
			random,
			unit,
			x,
			y: shoreY + 1,
		})
	}
	context.clearRect(0, shoreY, width, height - shoreY)
	return canvas
}

export function* paintJetty({
	jetty,
	stage,
}: {
	jetty: Jetty
	stage: SceneStage
}): PaintSteps {
	const { deckY, endX, scale } = jetty
	const { canvas, context } = createStageLayer(stage)
	drawJettyPosts({ context, jetty })
	drawJettyDeck({ context, jetty })
	yield

	// Three people, close together, with their backs to us.
	const middleX = endX - (stage.isCompact ? 66 : 128) * scale
	const adultSize = (stage.isCompact ? 58 : 66) * scale
	if (!stage.isCompact) {
		drawTelescope({
			color: SILHOUETTE,
			context,
			height: 88 * scale,
			rimColor: TELESCOPE_RIM,
			x: middleX - 128 * scale,
			y: deckY + 1,
		})
	}
	for (const watcher of WATCHERS) {
		yield
		bakeRimLitLayer({
			color: WATCHER_RIM,
			context,
			offsetX: 0.25,
			offsetY: 0.95,
			paint: (layerContext) =>
				drawWatcher({
					color: SILHOUETTE,
					context: layerContext,
					size: adultSize * watcher.size,
					watcher,
					x: middleX + watcher.offset * adultSize,
					y: deckY + 1.5,
				}),
			stage,
		})
	}
	return canvas
}

export function* paintSky(stage: SceneStage): PaintSteps {
	const { height, width } = stage
	const random = createRandom(SKY_SEED)
	const { canvas, context } = createStageLayer(stage)
	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: [
			[0, '#0a0d16'],
			[0.45, '#101626'],
			[0.78, '#1b2a3c'],
			[0.9, '#33474f'],
		],
		top: 0,
	})
	context.fillRect(0, 0, width, height)
	yield
	yield* paintMilkyWay({ context, random, stage })
	yield

	const starCount = (width * height) / 1700
	for (let index = 0; index < starCount; index += 1) {
		if (index % STARS_PER_SLICE === STARS_PER_SLICE - 1) yield
		const color = random() > 0.8 ? '255,228,200' : '220,230,255'
		context.fillStyle = `rgba(${color},${0.12 + random() ** 3 * 0.7})`
		fillCircle(
			context,
			random() * width,
			random() * height * 0.88,
			0.35 + random() ** 5 * 1.1,
		)
	}
	return canvas
}

export function placeJetty({
	height,
	isCompact,
	unit,
	width,
}: SceneStage): Jetty {
	const scale = (isCompact ? 0.62 : 1) * unit ** 0.5
	const waterY = height * (isCompact ? 0.985 : 0.925)
	return {
		deckY: waterY - 15 * scale,
		endX: width * (isCompact ? 0.6 : 0.335),
		scale,
		waterY,
	}
}

/** A layer the size of the stage, for painting across several setup steps. */
function createStageLayer({ height, pixelRatio, width }: SceneStage): Layer {
	const layer = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	layer.context.scale(pixelRatio, pixelRatio)
	return layer
}

/** A distant fir, built up from its own uneven boughs. */
function drawFir({
	color,
	context,
	height,
	random,
	unit,
	x,
	y,
}: {
	color: string
	context: CanvasRenderingContext2D
	height: number
	random: () => number
	unit: number
	x: number
	y: number
}) {
	context.fillStyle = color
	context.fillRect(
		x - height * 0.012,
		y - height * 0.96,
		height * 0.024,
		height,
	)
	const tiers = Math.max(7, Math.round(height / (2.6 * unit)))
	for (let tier = 0; tier < tiers; tier += 1) {
		const descent = tier / tiers
		const tierY = y - height * (0.98 - descent * 0.9)
		const tierWidth =
			height * (0.02 + 0.17 * descent ** 0.85) * (0.72 + random() * 0.5)
		for (const side of [-1, 1]) {
			const reach = tierWidth * (0.75 + random() * 0.45)
			context.beginPath()
			context.moveTo(x, tierY - height * 0.02)
			context.quadraticCurveTo(
				x + side * reach * 0.5,
				tierY + height * 0.004,
				x + side * reach,
				tierY + height * (0.028 + random() * 0.02),
			)
			context.quadraticCurveTo(
				x + side * reach * 0.45,
				tierY + height * 0.03,
				x,
				tierY + height * 0.034,
			)
			context.fill()
		}
	}
}

function drawJettyDeck({
	context,
	jetty: { deckY, endX, scale },
}: {
	context: CanvasRenderingContext2D
	jetty: Jetty
}) {
	const random = createRandom(JETTY_SEED)
	context.fillStyle = '#080b12'
	context.fillRect(-5, deckY, endX + 5, 5.5 * scale)
	for (let x = endX; x > -10; x -= (6.5 + random() * 1.2) * scale) {
		context.fillStyle = `rgba(150,180,220,${0.16 + random() * 0.24})`
		context.fillRect(x - 5.4 * scale, deckY, 5 * scale, 0.9)
		context.fillStyle = 'rgba(0,0,0,.6)'
		context.fillRect(x, deckY + 1, 0.8, 4.5 * scale)
	}
}

function drawJettyPosts({
	context,
	jetty: { deckY, endX, scale, waterY },
}: {
	context: CanvasRenderingContext2D
	jetty: Jetty
}) {
	const spacing = 74 * scale
	const drawPost = ({
		color,
		top,
		width,
		x,
	}: {
		color: string
		top: number
		width: number
		x: number
	}) => {
		context.fillStyle = color
		context.fillRect(x - width / 2, top, width, waterY - top + 1)
		context.fillStyle = 'rgba(134,164,204,.3)'
		context.fillRect(x + width / 2 - 0.9, top, 0.9, waterY - top)
		context.fillRect(x - width / 2, top, width, 0.8)
	}
	for (let x = endX - 26 * scale; x > -20; x -= spacing) {
		drawPost({
			color: '#0b1018',
			top: deckY,
			width: 4 * scale,
			x: x + 7 * scale,
		})
	}
	for (let x = endX - 9 * scale; x > -20; x -= spacing) {
		// Only the last post stands up above the deck.
		const rise = x > endX - 20 * scale ? 10 : 0
		drawPost({
			color: '#070a10',
			top: deckY - rise * scale,
			width: 6 * scale,
			x,
		})
	}
}

/** `reach` is how far each fade extends, as a fraction of the height. */
function fadeTopAndBottom({
	layer: { canvas, context },
	reach,
}: {
	layer: Layer
	reach: number
}) {
	context.globalCompositeOperation = 'destination-in'
	context.fillStyle = createVerticalGradient({
		bottom: canvas.height,
		context,
		stops: [
			[0, 'rgba(0,0,0,0)'],
			[reach, '#000'],
			[1 - reach, '#000'],
			[1, 'rgba(0,0,0,0)'],
		],
		top: 0,
	})
	context.fillRect(0, 0, canvas.width, canvas.height)
}

function* paintMilkyWay({
	context,
	random,
	stage: { height, unit, width },
}: {
	context: CanvasRenderingContext2D
	random: () => number
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const length = Math.hypot(width, height) * 1.7
	const breadth = 330 * unit
	const cloud = createCloudTexture({
		cells: 5,
		color: '#b9c4ea',
		cut: 0.34,
		gain: 1.5,
		isRound: false,
		seed: 44,
		size: 320,
	})
	yield
	const dustLane = createCloudTexture({
		cells: 6,
		color: '#0a0d16',
		cut: 0.45,
		gain: 2.4,
		isRound: false,
		seed: 12,
		size: 320,
	})
	yield

	// Every other copy is mirrored, so their edges match. They are joined at full
	// size, before any stretching, because blended edges would show as lines.
	const clouds = createLayer({ height: cloud.height, width: cloud.width * 4 })
	for (let index = 0; index < 4; index += 1) {
		const isMirrored = index % 2 === 1
		clouds.context.setTransform(
			isMirrored ? -1 : 1,
			0,
			0,
			1,
			(index + (index % 2)) * cloud.width,
			0,
		)
		clouds.context.drawImage(cloud, 0, 0)
	}
	const lane = createLayer(dustLane)
	lane.context.drawImage(dustLane, 0, 0)
	fadeTopAndBottom({ layer: lane, reach: 0.35 })

	const band = createLayer({ height: breadth, width: length })
	band.context.drawImage(clouds.canvas, 0, 0, length, breadth)
	band.context.globalAlpha = 0.9
	band.context.drawImage(lane.canvas, 0, 75 * unit, length, 180 * unit)
	band.context.globalAlpha = 1
	fadeTopAndBottom({ layer: band, reach: 0.5 })
	yield

	context.save()
	context.translate(width * 0.34, height * 0.4)
	context.rotate(-0.62)
	context.globalAlpha = 0.34
	context.drawImage(band.canvas, -length / 2, -165 * unit)
	context.globalAlpha = 1
	for (let index = 0; index < 1500; index += 1) {
		if (index % STARS_PER_SLICE === STARS_PER_SLICE - 1) yield
		const y = ((random() + random() + random()) / 3 - 0.5) * 400 * unit
		context.fillStyle = `rgba(220,228,255,${0.1 + random() ** 3 * 0.6})`
		const size = 0.5 + random() ** 4 * 0.9
		context.fillRect((random() - 0.5) * length, y, size, size)
	}
	context.restore()
}
