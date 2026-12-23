import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	clamp,
	createGlow,
	createLayer,
	createRandom,
	drawGlow,
	fillCircle,
	type Layer,
	lerp,
	smoothstep,
	TAU,
} from '../scene-kit/drawing'
import { drawDarkWindows, paintCity, paintFog } from './valentines-city'

type Bead = Point & { size: number }

type Car = {
	isLeaving: boolean
	/** Trips along the street per second. */
	pace: number
	size: number
	/** Where on its trip it is at the start. */
	start: number
}

/** A drop that gets heavy enough to run, wiping the glass as it goes. */
type Drip = Point & {
	length: number
	size: number
	speed: number
	startsAt: number
	startY: number
}

type Lamp = { depth: number; phase: number; side: number }

type LightGlows = { head: HTMLCanvasElement; tail: HTMLCanvasElement }

type Point = { x: number; y: number }

type Street = {
	cars: Car[]
	glows: LightGlows
	lamps: Lamp[]
	shoreY: number
}

/** A car or a street lamp, placed on the stage for one frame. */
type StreetLight = Point & { depth: number }

type Traffic = StreetLight & { car: Car; opacity: number }

const HEART_POINTS = 120
const HEART_STARTS_AT = 0.7
const HEART_SECONDS = 3.2
const FINGER_WIDTH = 13
const MIST_INTERVAL_SECONDS = 0.4
const MIST_ALPHA = 0.02
// Mist this thin rounds away to nothing before it can hide a trail completely.
const FADED_TRAIL_STRENGTH = 0.1
const DRIP_SPEED = 9
const DRIP_SLIP_SPEED = 60
const DRIP_SLIP_CHANCE = 0.05
const DRIP_MEAN_SPEED = lerp(DRIP_SPEED, DRIP_SLIP_SPEED, DRIP_SLIP_CHANCE)
// A wipe is soft at its edges and clear in the middle.
const WIPE_PASSES = [
	{ alpha: 0.35, scale: 1.35 },
	{ alpha: 0.7, scale: 1 },
	{ alpha: 1, scale: 0.7 },
]
const HEAD_COLOR = '#ffe6c4'
const LAMP_COLOR = '#ffc27a'
const TAIL_COLOR = '#ff5548'
const PAIR = [-1, 1]

export function* createValentinesScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, pixelRatio, unit, width } = stage
	const random = createRandom(37)
	const shoreY = height * (isCompact ? 0.955 : 0.87)
	const { canvas: city, windows } = yield* paintCity({ random, shoreY, stage })
	const fog = yield* paintFog({ city, random, stage })

	const mask = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	mask.context.scale(pixelRatio, pixelRatio)
	mask.context.fillRect(0, 0, width, height)
	const mist = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	yield

	const heart = createHeart(stage)
	const drips = createDrips({ heart, random, stage })
	const beads = Array.from({ length: isCompact ? 18 : 40 }, (): Bead => {
		const x = random() * width
		const y = height * random()
		const size = (0.7 + random() * 1.4) * unit
		return { size, x, y }
	})
	const street: Street = {
		...createTraffic({ isCompact, random }),
		glows: { head: createGlow('#ffe3b8'), tail: createGlow(TAIL_COLOR) },
		shoreY,
	}

	let hasStarted = false
	let drawnCount = 0
	let secondsSinceMist = 0

	const drawHeart = (from: number, to: number, strength?: number) => {
		for (let index = from; index < to; index += 1) {
			wipeGlass({
				context: mask.context,
				from: heart[index],
				strength,
				to: heart[index + 1],
				width: FINGER_WIDTH * unit,
			})
		}
	}

	return {
		draw: ({ context, time }) => {
			context.drawImage(city, 0, 0, width, height)
			drawDarkWindows({ context, time, windows })
			const traffic = placeTraffic({ stage, street, time })
			drawStreetLights({ context, stage, street, traffic })
			paintMist({ fog, mask, mist, stage, street, time, traffic })
			context.drawImage(mist.canvas, 0, 0, width, height)
			for (const bead of beads) drawBead(context, bead)
			for (const { size, startsAt, x, y } of drips) {
				if (time <= startsAt - 2) continue
				const growth = clamp((time - startsAt + 2) / 2)
				drawBead(context, { size: size * growth, x, y })
			}
		},
		step: ({ delta, time }) => {
			if (!hasStarted) {
				hasStarted = true
				settleDrips({ context: mask.context, drips, time: time - delta, unit })
			}

			secondsSinceMist += delta
			if (secondsSinceMist > MIST_INTERVAL_SECONDS) {
				// The glass mists over again, except where the heart is.
				secondsSinceMist = 0
				mask.context.globalCompositeOperation = 'source-over'
				mask.context.globalAlpha = MIST_ALPHA
				mask.context.fillRect(0, 0, width, height)
				drawHeart(0, drawnCount, 0.06)
			}

			const progress = clamp((time - HEART_STARTS_AT) / HEART_SECONDS)
			const targetCount = Math.floor(progress * HEART_POINTS)
			drawHeart(drawnCount, targetCount)
			drawnCount = targetCount

			for (const drip of drips) {
				if (time < drip.startsAt || drip.y - drip.startY > drip.length) continue
				const targetSpeed =
					random() > 1 - DRIP_SLIP_CHANCE ? DRIP_SLIP_SPEED : DRIP_SPEED
				drip.speed = lerp(drip.speed, targetSpeed, 0.09)
				const y = drip.y + drip.speed * delta * unit
				wipeGlass({
					context: mask.context,
					from: drip,
					to: { x: drip.x, y },
					width: drip.size * 1.3,
				})
				drip.y = y
			}
		},
	}
}

function createDrips({
	heart,
	random,
	stage,
}: {
	heart: readonly Point[]
	random: () => number
	stage: SceneStage
}): Drip[] {
	const { height, unit, width } = stage
	const heartDrips = [
		{ length: 46, point: heart[61], startsAt: 4.4 },
		{ length: 26, point: heart[40], startsAt: 5.6 },
		{ length: 34, point: heart[83], startsAt: 6.4 },
		{ length: 15, point: heart[20], startsAt: 7.4 },
	].map(({ length, point, startsAt }): Drip => ({
		length: length * unit,
		size: 2.7 * unit,
		speed: 0,
		startsAt,
		startY: point.y,
		x: point.x,
		y: point.y,
	}))
	// Every so often, another drop gets heavy enough to run.
	const looseDrips = Array.from({ length: 40 }, (_, index): Drip => {
		const x = random() * width
		const y = height * random() * 0.8
		const startsAt = 3 + index * 4.2 + random() * 3
		const length = (90 + random() * 240) * unit
		const size = (2 + random() * 1.6) * unit
		return { length, size, speed: 0, startsAt, startY: y, x, y }
	})
	return [...heartDrips, ...looseDrips]
}

/** The path of a finger. It ends just past where it began. */
function createHeart({ height, isCompact, unit, width }: SceneStage): Point[] {
	const centerX = width * (isCompact ? 0.66 : 0.745)
	const centerY = height * (isCompact ? 0.945 : 0.79)
	const scale = (isCompact ? 2.7 : 6.4) * unit
	return Array.from({ length: HEART_POINTS + 1 }, (_, index) => {
		const angle = 0.06 + (index / HEART_POINTS) * (TAU + 0.02)
		const wobble = 1 + 0.018 * Math.sin(angle * 3 + 1)
		const rise =
			13 * Math.cos(angle) -
			5 * Math.cos(2 * angle) -
			2 * Math.cos(3 * angle) -
			Math.cos(4 * angle)
		return {
			x:
				centerX +
				16 * Math.sin(angle) ** 3 * scale * wobble +
				Math.sin(angle * 2) * 1.6,
			y: centerY - rise * scale * wobble,
		}
	})
}

/** Red lights drive away, and white ones come closer. */
function createTraffic({
	isCompact,
	random,
}: {
	isCompact: boolean
	random: () => number
}): { cars: Car[]; lamps: Lamp[] } {
	const cars = Array.from({ length: isCompact ? 11 : 20 }, (_, index): Car => {
		const start = (index * 0.618 + random() * 0.06) % 1
		const size = 0.85 + random() * 0.35
		return {
			isLeaving: index % 2 === 1,
			pace: 0.0085 * (1 + (index % 2) * 0.12),
			size,
			start,
		}
	})
	const lamps = [1.5, 2, 2.7, 3.7, 5.2, 7.5, 11].flatMap((depth) =>
		PAIR.map((side): Lamp => ({ depth, phase: random() * TAU, side })),
	)
	return { cars, lamps }
}

function drawBead(
	context: CanvasRenderingContext2D,
	{ size, x, y }: Bead,
): void {
	const gradient = context.createLinearGradient(x, y - size, x, y + size)
	gradient.addColorStop(0, 'rgba(8,8,16,.8)')
	gradient.addColorStop(1, 'rgba(226,170,150,.62)')
	context.fillStyle = gradient
	context.beginPath()
	context.ellipse(x, y, size, size * 1.25, 0, 0, TAU)
	context.fill()
	context.fillStyle = 'rgba(255,255,255,.55)'
	fillCircle(context, x - size * 0.3, y - size * 0.45, size * 0.2)
}

/** Out of focus, a light is a disc: its size barely changes with distance. */
function drawFoggedLight({
	color,
	context,
	glow,
	opacity,
	radius,
	x,
	y,
}: {
	color: string
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	opacity: number
	radius: number
	x: number
	y: number
}) {
	context.globalAlpha = 0.13 * opacity
	context.fillStyle = color
	fillCircle(context, x, y, radius)
	context.globalAlpha = 0.09 * opacity
	context.strokeStyle = color
	context.lineWidth = 1
	context.beginPath()
	context.arc(x, y, radius - 0.5, 0, TAU)
	context.stroke()
	drawGlow(context, glow, { alpha: 0.13 * opacity, radius: radius * 3.2, x, y })
}

/** The street in focus, as it shows through the wiped glass. */
function drawStreetLights({
	context,
	stage,
	street,
	traffic,
}: {
	context: CanvasRenderingContext2D
	stage: SceneStage
	street: Street
	traffic: readonly Traffic[]
}) {
	const { glows } = street
	const { unit } = stage
	context.globalCompositeOperation = 'lighter'
	for (const { car, depth, opacity, x, y } of traffic) {
		for (const side of PAIR) {
			drawGlow(context, car.isLeaving ? glows.tail : glows.head, {
				alpha: 0.95 * opacity,
				radius: (3 + 9 / depth) * unit,
				x: x + (side * 15 * unit) / depth,
				y,
			})
		}
	}
	for (const lamp of street.lamps) {
		const { depth, x, y } = placeLamp({ lamp, stage, street })
		drawGlow(context, glows.head, {
			alpha: 0.8,
			radius: (3 + 6 / depth) * unit,
			x,
			y,
		})
	}
	context.globalCompositeOperation = 'source-over'
	context.globalAlpha = 1
}

/** The fog and the same traffic seen through it, minus what has been wiped. */
function paintMist({
	fog,
	mask,
	mist,
	stage,
	street,
	time,
	traffic,
}: {
	fog: HTMLCanvasElement
	mask: Layer
	mist: Layer
	stage: SceneStage
	street: Street
	time: number
	traffic: readonly Traffic[]
}) {
	const { context } = mist
	const { glows } = street
	const { pixelRatio, unit } = stage
	context.globalCompositeOperation = 'copy'
	context.drawImage(fog, 0, 0)
	context.globalCompositeOperation = 'lighter'
	context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
	for (const lamp of street.lamps) {
		const { depth, x, y } = placeLamp({ lamp, stage, street })
		drawFoggedLight({
			color: LAMP_COLOR,
			context,
			glow: glows.head,
			opacity: 0.75 + 0.08 * Math.sin(time * 0.7 + lamp.phase),
			radius: (8 + 6 / depth) * unit,
			x,
			y,
		})
	}
	for (const { car, depth, opacity, x, y } of traffic) {
		for (const side of PAIR) {
			drawFoggedLight({
				color: car.isLeaving ? TAIL_COLOR : HEAD_COLOR,
				context,
				glow: car.isLeaving ? glows.tail : glows.head,
				opacity,
				radius: (7 + 8 / depth) * car.size * unit,
				x: x + (side * 15 * unit) / depth,
				y,
			})
		}
	}
	context.setTransform(1, 0, 0, 1, 0, 0)
	context.globalAlpha = 1
	context.globalCompositeOperation = 'destination-in'
	context.drawImage(mask.canvas, 0, 0)
}

function placeLamp({
	lamp,
	stage,
	street,
}: {
	lamp: Lamp
	stage: SceneStage
	street: Street
}): StreetLight {
	const base = placeOnStreet({
		depth: lamp.depth,
		side: lamp.side * 1.5,
		stage,
		street,
	})
	return { ...base, y: base.y - (255 * stage.unit) / lamp.depth }
}

/** A long, straight street, seen from an upstairs window. */
function placeOnStreet({
	depth,
	side,
	stage,
	street,
}: {
	/** 1 is right below the window. */
	depth: number
	/** Below 0 is left of the middle of the street. */
	side: number
	stage: SceneStage
	street: Street
}): StreetLight {
	const { height, isCompact, unit, width } = stage
	const vanishingX = width * (isCompact ? 0.36 : 0.4)
	const vanishingY = street.shoreY - 9 * unit
	const halfWidth = width * (isCompact ? 0.3 : 0.17)
	return {
		depth,
		x: vanishingX + (side * halfWidth) / depth,
		y: vanishingY + (height + 26 * unit - vanishingY) / depth,
	}
}

/** Every car on the street, the farthest first. */
function placeTraffic({
	stage,
	street,
	time,
}: {
	stage: SceneStage
	street: Street
	time: number
}): Traffic[] {
	return street.cars
		.map((car): Traffic => {
			const trip = (car.start + time * car.pace) % 1
			const depth = car.isLeaving
				? lerp(1.02, 11, trip ** 1.25)
				: lerp(11, 1.02, 1 - (1 - trip) ** 1.25)
			const side = car.isLeaving ? -0.55 : 0.55
			return {
				...placeOnStreet({ depth, side, stage, street }),
				car,
				opacity: smoothstep(trip * 9) * smoothstep((1 - trip) * 9),
			}
		})
		.sort((first, second) => second.depth - first.depth)
}

/**
 * A resized window starts late. Drops that should already have run are moved
 * to where they would be, with trails that have partly misted over.
 */
function settleDrips({
	context,
	drips,
	time,
	unit,
}: {
	context: CanvasRenderingContext2D
	drips: readonly Drip[]
	time: number
	unit: number
}) {
	const speed = DRIP_MEAN_SPEED * unit
	for (const drip of drips) {
		const runningSeconds = time - drip.startsAt
		if (runningSeconds <= 0) continue
		const distance = Math.min(runningSeconds * speed, drip.length)
		const trailAge = runningSeconds - distance / speed / 2
		const end = { x: drip.x, y: drip.startY + distance }
		wipeGlass({
			context,
			from: drip,
			strength: Math.max(
				FADED_TRAIL_STRENGTH,
				(1 - MIST_ALPHA) ** (trailAge / MIST_INTERVAL_SECONDS),
			),
			to: end,
			width: drip.size * 1.3,
		})
		drip.speed = DRIP_MEAN_SPEED
		drip.y = end.y
	}
}

function wipeGlass({
	context,
	from,
	strength = 1,
	to,
	width,
}: {
	context: CanvasRenderingContext2D
	from: Point
	strength?: number
	to: Point
	width: number
}) {
	context.globalCompositeOperation = 'destination-out'
	context.lineCap = 'round'
	for (const { alpha, scale } of WIPE_PASSES) {
		context.globalAlpha = alpha * strength
		context.lineWidth = width * scale
		context.beginPath()
		context.moveTo(from.x, from.y)
		context.lineTo(to.x, to.y)
		context.stroke()
	}
}
