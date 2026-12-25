import type { SceneStage } from '../scene-kit/scene'
import type {
	Constellation,
	MeteorShower,
} from './meteor-shower-constellations'

import {
	clamp,
	type Color,
	createGlow,
	createLayer,
	createRandom,
	drawGlow,
	lerp,
	mixColors,
	smoothstep,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

type Meteor = {
	/** Seconds since its first light, which may still be to come. */
	age: number
	brightness: number
	directionX: number
	directionY: number
	/** Where along its path it flares up, from 0 to 1. */
	flareAt: number
	length: number
	life: number
	/** Makes each one burn unevenly in its own way. */
	phase: number
	sparks: readonly Spark[]
	/** Seconds that its glowing train outlasts it. */
	trainLife: number
	x: number
	y: number
}

/** A fragment that breaks off and falls behind. */
type Spark = {
	/** Where along the path it breaks off, from 0 to 1. */
	at: number
	drift: number
	life: number
	size: number
}

type Sprites = {
	head: HTMLCanvasElement
	train: HTMLCanvasElement | null
}

type TrailColors = { end: Color; middle: Color; start: Color }

const FIRST_METEOR_SECONDS = 0.8
const LONGEST_WAIT_SECONDS = 9
const SHORTEST_WAIT_SECONDS = 6.5
const FADE_SECONDS = 1.4
const BUSIEST_RATE = 110
const HEAD_SLOWING = 1.7

/** How long the trail stays white behind the head. */
const HOT_SECONDS = 0.22
const TRAIL_STEPS = 36
const TRAIN_SPACING = 3
// The glow around the trail is built up from many faint layers, so none of them
// shows an edge.
const SHEATH_LAYERS = 9
const SHEATH_LAYER_ALPHA = 0.05
const SHEATH_WIDTH = 5.5
const CORE_ALPHA = 0.85
const CORE_WIDTH = 0.8

const SPARK_BRIGHTNESS = 0.6
const SPARK_DRAG_SECONDS = 0.45

const WHITE: Color = [255, 255, 255]
// Air glows green where a meteor first hits it, and hot metal glows warmer.
const AIR_GREEN: Color = [112, 232, 190]
const METAL_WARM: Color = [255, 176, 140]

const HEAD_WIDTH = 224
const HEAD_HEIGHT = 96
const HEAD_X = 178
const HEAD_RADIUS = 20
const HEAD_TAIL = 8

export function createMeteors({
	radiant,
	shower,
	stage,
}: {
	radiant: Constellation['radiant']
	shower: MeteorShower
	stage: SceneStage
}): {
	/** Expects a context that adds light. */
	draw: (params: { context: CanvasRenderingContext2D; time: number }) => void
} {
	const color = toRgb(shower.color)
	const colors: TrailColors = {
		end: mixColors(color, METAL_WARM, 0.5),
		middle: color,
		start: mixColors(color, AIR_GREEN, 0.6),
	}
	const sprites: Sprites = {
		head: createHead(color),
		train: shower.train ? createGlow(shower.train.color) : null,
	}
	return {
		draw: ({ context, time }) => {
			const latest = Math.floor(time / getInterval(shower))
			// The one before may still be fading.
			for (const index of [latest - 1, latest]) {
				if (index < 0) continue
				const meteor = createMeteor({ index, radiant, shower, stage, time })
				const { age, life, trainLife } = meteor
				if (age <= 0 || age > life + FADE_SECONDS + trainLife) continue
				drawMeteor({ colors, context, meteor, sprites })
			}
		},
	}
}

/** A moment with a meteor in the sky, for people who prefer no motion. */
export function getMeteorStillTime(shower: MeteorShower): number {
	const { life, startsAt } = createTiming({
		index: 0,
		random: createMeteorRandom(0),
		shower,
	})
	return startsAt + life * 0.55
}

/** A teardrop of glowing air around a small white core, facing right. */
function createHead(color: Color): HTMLCanvasElement {
	const { canvas, context } = createLayer({
		height: HEAD_HEIGHT,
		width: HEAD_WIDTH,
	})
	const image = context.createImageData(HEAD_WIDTH, HEAD_HEIGHT)
	for (let index = 0; index < HEAD_WIDTH * HEAD_HEIGHT; index += 1) {
		const ahead = ((index % HEAD_WIDTH) - HEAD_X) / HEAD_RADIUS
		const aside =
			(Math.floor(index / HEAD_WIDTH) - HEAD_HEIGHT / 2) / HEAD_RADIUS
		const behind = Math.max(0, -ahead)
		const taper = clamp(1 - behind / HEAD_TAIL)
		const front = Math.max(0, ahead) * 1.5
		const air =
			Math.exp(
				-2.1 * ((aside / (0.25 + 0.75 * taper ** 1.6)) ** 2 + front ** 2),
			) *
			taper ** 2.6
		const core =
			Math.exp(-26 * ((aside / (0.3 + 0.7 * taper)) ** 2 + front ** 2)) *
			taper ** 5
		const light = clamp(0.42 * air + core)
		const shade = mixColors(color, WHITE, clamp(core * 1.4))
		image.data.set([...shade, 255 * light], index * 4)
	}
	context.putImageData(image, 0, 0)
	return canvas
}

/** Every meteor depends only on its index, so nothing needs remembering. */
function createMeteor({
	index,
	radiant,
	shower,
	stage: { height, unit, width },
	time,
}: {
	index: number
	radiant: Constellation['radiant']
	shower: MeteorShower
	stage: SceneStage
	time: number
}): Meteor {
	const random = createMeteorRandom(index)
	const { life, startsAt } = createTiming({ index, random, shower })
	const brightness = 0.5 + random() ** 1.5 * 0.5
	const angle = Math.PI * (0.72 + random() * 0.16)
	const distance = (50 + random() * 170) * unit
	// Half of them start near the radiant, and the others anywhere above.
	const isStray = random() > 0.45
	const strayX = width * (0.1 + random() * 0.6)
	const strayY = height * (0.04 + random() * 0.16)
	const directionX = Math.cos(angle)
	const directionY = Math.sin(angle)
	const flareAt = 0.6 + random() * 0.16
	const sparkCount =
		brightness > SPARK_BRIGHTNESS ? 3 + Math.floor(random() * 3) : 0
	return {
		age: time - startsAt,
		brightness,
		directionX,
		directionY,
		flareAt,
		length:
			(130 + random() * 110) *
			(0.8 + brightness * 0.2) *
			(shower.lengthScale ?? 1) *
			unit ** 0.5,
		life,
		phase: random() * TAU,
		sparks: Array.from({ length: sparkCount }, () => ({
			at: flareAt - 0.12 + random() * 0.2,
			drift: (0.35 + random() * 0.65) * (random() > 0.5 ? 1 : -1),
			life: 0.7 + random() * 0.7,
			size: 0.6 + random() * 0.6,
		})),
		trainLife:
			brightness > SPARK_BRIGHTNESS ? (shower.train?.strength ?? 0) * 1.6 : 0,
		x: isStray ? strayX : radiant.x + directionX * distance,
		y: isStray ? strayY : radiant.y + directionY * distance,
	}
}

const createMeteorRandom = (index: number) => createRandom(index * 97 + 5)

function createTiming({
	index,
	random,
	shower,
}: {
	index: number
	random: () => number
	shower: MeteorShower
}): { life: number; startsAt: number } {
	const interval = getInterval(shower)
	const wait = FIRST_METEOR_SECONDS + random() * interval * 0.45
	// Speeds are stretched out a lot, and still in the right order.
	const life = 1.15 + 34 / shower.speed + random() * 0.5
	return { life, startsAt: index * interval + wait }
}

function drawHead({
	alpha,
	context,
	head,
	meteor: { directionX, directionY },
	radius,
	x,
	y,
}: {
	alpha: number
	context: CanvasRenderingContext2D
	head: HTMLCanvasElement
	meteor: Meteor
	radius: number
	x: number
	y: number
}) {
	if (alpha <= 0.004) return
	const scale = radius / HEAD_RADIUS
	context.save()
	context.translate(x, y)
	context.rotate(Math.atan2(directionY, directionX))
	context.globalAlpha = Math.min(1, alpha)
	context.drawImage(
		head,
		-HEAD_X * scale,
		(-HEAD_HEIGHT / 2) * scale,
		HEAD_WIDTH * scale,
		HEAD_HEIGHT * scale,
	)
	context.restore()
}

function drawMeteor({
	colors,
	context,
	meteor,
	sprites: { head, train },
}: {
	colors: TrailColors
	context: CanvasRenderingContext2D
	meteor: Meteor
	sprites: Sprites
}) {
	const { age, brightness, directionX, directionY, length, life, x, y } = meteor
	if (train && meteor.trainLife) drawTrain({ context, glow: train, meteor })
	drawTrail({ colors, context, meteor })
	for (const spark of meteor.sparks) {
		drawSpark({ context, head, meteor, spark })
	}
	if (age >= life) return
	const position = getHeadPosition(meteor)
	const burn = getBurn({ meteor, position })
	drawHead({
		alpha: brightness * burn * 1.1,
		context,
		head,
		meteor,
		radius: (2.6 + brightness * 4.4) * (0.5 + 0.5 * burn),
		x: x + directionX * length * position,
		y: y + directionY * length * position,
	})
}

function drawSpark({
	context,
	head,
	meteor,
	spark: { at, drift, life, size },
}: {
	context: CanvasRenderingContext2D
	head: HTMLCanvasElement
	meteor: Meteor
	spark: Spark
}) {
	const { brightness, directionX, directionY, length, x, y } = meteor
	const age = getSecondsSincePassed({ meteor, position: at })
	if (age <= 0 || age >= life) return
	// It leaves at the speed of the head, then the air slows it down sooner.
	const speed =
		((length * HEAD_SLOWING) / meteor.life) * (1 - at) ** (1 - 1 / HEAD_SLOWING)
	const slowing = 1 - Math.exp(-age / SPARK_DRAG_SECONDS)
	const distance = length * at + speed * SPARK_DRAG_SECONDS * slowing * 0.8
	const aside = drift * slowing * 13
	const flicker = 0.75 + 0.25 * Math.sin(age * 17 + drift * 9)
	drawHead({
		alpha: brightness * (1 - age / life) ** 1.3 * flicker,
		context,
		head,
		meteor,
		radius: size * (2.6 - age / life),
		x: x + directionX * distance - directionY * aside,
		y: y + directionY * distance + directionX * aside + age ** 2 * 5,
	})
}

/** Every point lights up as the head passes, then cools by itself. */
function drawTrail({
	colors,
	context,
	meteor,
}: {
	colors: TrailColors
	context: CanvasRenderingContext2D
	meteor: Meteor
}) {
	const { brightness, directionX, directionY, length, x, y } = meteor
	const headPosition = getHeadPosition(meteor)
	const headX = x + directionX * length * headPosition
	const headY = y + directionY * length * headPosition
	const core = context.createLinearGradient(x, y, headX, headY)
	const sheath = context.createLinearGradient(x, y, headX, headY)
	const coreWidths: number[] = []
	const sheathWidths: number[] = []
	for (let index = 0; index <= TRAIL_STEPS; index += 1) {
		const progress = index / TRAIL_STEPS
		const position = headPosition * progress
		const cooling = getSecondsSincePassed({ meteor, position })
		const heat = Math.exp(-cooling / HOT_SECONDS)
		const light =
			getBurn({ meteor, position }) *
			(0.55 * smoothstep(1 - cooling / FADE_SECONDS) + 0.45 * heat)
		const color = getTrailColor({ colors, position })
		const alpha = clamp(brightness * light)
		core.addColorStop(
			progress,
			toCss(mixColors(color, WHITE, 0.25 + 0.75 * heat), alpha),
		)
		sheath.addColorStop(progress, toCss(color, alpha))
		const width = (0.45 + brightness * 0.75) * light ** 0.5
		coreWidths.push(width * CORE_WIDTH)
		// It spreads out behind the head, which has a glow of its own.
		sheathWidths.push(
			width * SHEATH_WIDTH * (0.2 + 0.8 * smoothstep(cooling / 0.35)),
		)
	}
	context.globalAlpha = SHEATH_LAYER_ALPHA
	context.fillStyle = sheath
	for (let layer = 1; layer <= SHEATH_LAYERS; layer += 1) {
		const scale = layer / SHEATH_LAYERS
		traceTrail({ context, headPosition, meteor, scale, widths: sheathWidths })
		context.fill()
	}
	context.globalAlpha = CORE_ALPHA
	context.fillStyle = core
	traceTrail({ context, headPosition, meteor, scale: 1, widths: coreWidths })
	context.fill()
}

/** The glowing trail that a bright meteor leaves, drifting as it fades. */
function drawTrain({
	context,
	glow,
	meteor,
}: {
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	meteor: Meteor
}) {
	const { brightness, directionX, directionY, length, trainLife, x, y } = meteor
	const puffs = Math.ceil(length / TRAIN_SPACING)
	for (let index = 0; index <= puffs; index += 1) {
		const position = index / puffs
		const cooling = getSecondsSincePassed({ meteor, position })
		if (cooling <= 0) continue
		const unevenness = Math.sin(position * 13 + x) * Math.sin(position * 29 + y)
		drawGlow(context, glow, {
			alpha:
				0.15 *
				brightness *
				getBurn({ meteor, position }) *
				(1 + 0.4 * unevenness) *
				smoothstep(cooling / 0.7) *
				smoothstep(1 - cooling / (FADE_SECONDS + trainLife)),
			radius: 4 + cooling * 2.2,
			// High winds bend it a little more in some places than others.
			x: x + directionX * length * position + cooling * (2 + unevenness),
			y:
				y +
				directionY * length * position -
				cooling * (2.4 + Math.sin(position * 5 + x) * 1.6),
		})
	}
}

/**
 * How brightly a meteor burns at a position along its path. It swells, flares,
 * and dies away gradually, so neither end of its trail is ever cut off.
 */
function getBurn({
	meteor: { brightness, flareAt, phase },
	position,
}: {
	meteor: Meteor
	position: number
}): number {
	const swell =
		0.6 * smoothstep(position / 0.24) + 0.4 * smoothstep(position / 0.7)
	const flicker =
		1 +
		0.2 * Math.sin(position * 21 + phase) * Math.sin(position * 37 + phase * 2)
	const flare =
		0.45 * brightness * Math.exp(-(((position - flareAt) / 0.07) ** 2))
	return swell * smoothstep((1 - position) / 0.26) * (flicker + flare)
}

function getHeadPosition({ age, life }: Meteor): number {
	return 1 - (1 - clamp(age / life)) ** HEAD_SLOWING
}

const getInterval = ({ rate }: MeteorShower) =>
	lerp(LONGEST_WAIT_SECONDS, SHORTEST_WAIT_SECONDS, clamp(rate / BUSIEST_RATE))

/** Negative until the head gets there. */
function getSecondsSincePassed({
	meteor: { age, life },
	position,
}: {
	meteor: Meteor
	position: number
}): number {
	return age - life * (1 - (1 - position) ** (1 / HEAD_SLOWING))
}

function getTrailColor({
	colors: { end, middle, start },
	position,
}: {
	colors: TrailColors
	position: number
}): Color {
	return position < 0.5
		? mixColors(start, middle, smoothstep(position / 0.5))
		: mixColors(middle, end, smoothstep((position - 0.5) / 0.4))
}

/** Outlines the trail, following `widths` from its start to a rounded head. */
function traceTrail({
	context,
	headPosition,
	meteor: { directionX, directionY, length, x, y },
	scale,
	widths,
}: {
	context: CanvasRenderingContext2D
	headPosition: number
	meteor: Meteor
	scale: number
	widths: readonly number[]
}) {
	const angle = Math.atan2(directionY, directionX)
	const lineTo = (step: number, side: number) => {
		const distance = (length * headPosition * step) / TRAIL_STEPS
		const offset = widths[step] * scale * side
		context.lineTo(
			x + directionX * distance - directionY * offset,
			y + directionY * distance + directionX * offset,
		)
	}
	context.beginPath()
	context.moveTo(x, y)
	for (let step = 0; step <= TRAIL_STEPS; step += 1) lineTo(step, 1)
	context.arc(
		x + directionX * length * headPosition,
		y + directionY * length * headPosition,
		widths[TRAIL_STEPS] * scale,
		angle + Math.PI / 2,
		angle - Math.PI / 2,
		true,
	)
	for (let step = TRAIL_STEPS; step >= 0; step -= 1) lineTo(step, -1)
}
