import type { SceneStage } from '../scene-kit/scene'

import {
	clamp,
	createLayer,
	createRandom,
	createVerticalGradient,
	fillCircle,
	type Layer,
	lerp,
	TAU,
} from '../scene-kit/drawing'

export type Bead = Point & { radius: number }

export type Point = { x: number; y: number }

/** A small drop that stays put until a bigger one runs into it. */
type RestingBead = Bead & {
	/** How fast it grows or dries up, per second. */
	rate: number
	/** The size it is heading for. It is gone once it dries up to 0. */
	targetRadius: number
}

/** A drop heavy enough to run. Sizes and distances are in stage units. */
type Runner = Bead & {
	isRunning: boolean
	/** Whether it is still filling up for its first run. */
	isSwelling: boolean
	/** How far it runs before it leaves the next bead behind. */
	nextBeadIn: number
	/** How far it moves sideways for every unit down. */
	slope: number
	speed: number
	/** How much of the mist it takes with it, from 0 to 1. */
	strength: number
}

type Source = Point & { startsAt: number; strength: number }

const BEAD_SPRITE_RADIUS = 24
const BEAD_COUNT = 460
const COMPACT_BEAD_COUNT = 130
const TRAIL_BEAD_SECONDS = 34

// Where the glass grips, a drop needs to be bigger than this to keep running.
const GRIP_RADIUS = 2
/** It takes more water to set off than to keep going. */
const SET_OFF_SCALE = 1.2
const LARGEST_RADIUS = 5.6
const SWELL_PER_SECOND = 0.75
const CONDENSATION_PER_SECOND = 0.1
const COLLECTED_PER_UNIT = 0.0115

const SPEED_SCALE = 19
const TOP_SPEED = 68
const VEER = 1.1
/** How far a drop runs before it has straightened up again. */
const STRAIGHTEN_DISTANCE = 26

/** Where water gathers on the heart, by the index of its point. */
const HEART_SOURCES = [
	{ index: 61, startsAt: 4.7 },
	{ index: 38, startsAt: 6.2 },
	{ index: 84, startsAt: 7.4 },
]
const FIRST_LOOSE_SECONDS = 11
const LOOSE_INTERVAL_SECONDS = 15
const COMPACT_LOOSE_INTERVAL_SECONDS = 22
/** Every so often, the heart drips again instead. */
const HEART_TURN = 4

const CATCH_UP_SECONDS = 45
const CATCH_UP_STEP_SECONDS = 1 / 15

const TRAIL_WIPES = [
	{ alpha: 0.4, scale: 1.5 },
	{ alpha: 0.75, scale: 0.9 },
]

/** A drop bends the light, so its top is dark and its bottom is bright. */
export function createBeadSprite(): HTMLCanvasElement {
	const radius = BEAD_SPRITE_RADIUS
	const size = radius * 3
	const center = size / 2
	const { canvas, context } = createLayer({ height: size, width: size })
	context.fillStyle = createVerticalGradient({
		bottom: center + radius * 1.2,
		context,
		stops: [
			[0, 'rgba(9,8,14,.75)'],
			[1, 'rgba(206,146,142,.68)'],
		],
		top: center - radius,
	})
	context.beginPath()
	context.ellipse(center, center, radius, radius * 1.2, 0, 0, TAU)
	context.fill()
	context.fillStyle = 'rgba(240,222,222,.5)'
	fillCircle(
		context,
		center - radius * 0.3,
		center - radius * 0.45,
		radius * 0.2,
	)
	return canvas
}

/**
 * Water on the misted glass. Drops swell until they are too heavy to hold on,
 * then run, taking in the mist and the beads that they meet on the way.
 */
export function createDrops({
	finger,
	heart,
	mask,
	sprite,
	stage,
}: {
	finger: number
	heart: readonly Point[]
	/** Opaque where the glass is misted. Drops wipe their trails out of it. */
	mask: Layer
	sprite: HTMLCanvasElement
	stage: SceneStage
}): {
	draw: (context: CanvasRenderingContext2D) => void
	step: (params: { delta: number; time: number }) => void
} {
	const { height, isCompact, unit, width } = stage
	const random = createRandom(58)
	const interval = isCompact
		? COMPACT_LOOSE_INTERVAL_SECONDS
		: LOOSE_INTERVAL_SECONDS
	const beadCount = isCompact ? COMPACT_BEAD_COUNT : BEAD_COUNT
	const heartSources = HEART_SOURCES.map(({ index, startsAt }): Source => ({
		startsAt,
		strength: 0.95,
		x: heart[index].x,
		y: heart[index].y + finger * 0.4,
	}))
	const createRestingBead = (): RestingBead => {
		const targetRadius = (0.35 + random() ** 4 * 1.75) * unit
		const x = random() * width
		const y = height * random() ** 0.7
		// The finger has already swept up the ones along the heart.
		const isSwept = heart.some(
			(point) => Math.hypot(point.x - x, point.y - y) < finger * 0.8,
		)
		return isSwept
			? createRestingBead()
			: { radius: 0, rate: targetRadius / 25, targetRadius, x, y }
	}
	const getSource = (index: number): Source => {
		if (index < heartSources.length) return heartSources[index]
		const turn = index - heartSources.length
		const seeded = createRandom(turn * 97 + 37)
		const startsAt = FIRST_LOOSE_SECONDS + (turn + seeded() * 0.4) * interval
		if (turn % HEART_TURN === HEART_TURN - 1) {
			const source = heartSources[Math.floor(seeded() * heartSources.length)]
			return { ...source, startsAt }
		}
		return {
			startsAt,
			strength: 0.62 + seeded() * 0.25,
			x: width * (0.03 + seeded() * 0.94),
			y: height * seeded() * 0.6,
		}
	}

	let beads = Array.from({ length: beadCount }, () => {
		const bead = createRestingBead()
		return { ...bead, radius: bead.targetRadius }
	})
	let runners: Runner[] = []
	let nextSource = 0
	let hasStarted = false

	const advance = ({ delta, time }: { delta: number; time: number }) => {
		for (
			let source = getSource(nextSource);
			source.startsAt <= time;
			source = getSource(nextSource)
		) {
			nextSource += 1
			// A resized window starts late, when old drops have run off already.
			if (time - source.startsAt > 1) continue
			runners.push({
				isRunning: false,
				isSwelling: true,
				nextBeadIn: 12 * unit,
				radius: 0.4 * unit,
				slope: 0,
				speed: 0,
				strength: source.strength,
				x: source.x,
				y: source.y,
			})
		}

		beads = beads.flatMap((bead) => {
			const change = bead.rate * delta
			const { targetRadius } = bead
			const radius =
				bead.radius < targetRadius
					? Math.min(targetRadius, bead.radius + change)
					: Math.max(targetRadius, bead.radius - change)
			return radius > 0 || targetRadius > 0 ? [{ ...bead, radius }] : []
		})

		for (const runner of runners) {
			if (runner.radius === 0) continue
			const from = { x: runner.x, y: runner.y }
			moveRunner({ delta, runner, unit })
			if (!runner.isRunning) continue
			const left = leaveBead({ from, random, runner, unit })
			beads = absorbBeads({ beads, createRestingBead, runner })
			absorbRunners({ runner, runners })
			if (left) beads.push(left)
			wipeTrail({ context: mask.context, from, runner, unit })
		}
		runners = runners.filter(
			({ radius, y }) => radius > 0 && y < height + radius * 2,
		)
	}

	return {
		draw: (context) => {
			context.globalAlpha = 0.42
			for (const bead of beads) drawBead({ bead, context, sprite })
			context.globalAlpha = 1
			for (const runner of runners) {
				const stretch = 1 + 0.45 * clamp(runner.speed / (TOP_SPEED * unit))
				drawBead({ bead: runner, context, sprite, stretch })
			}
		},
		step: ({ delta, time }) => {
			if (!hasStarted) {
				hasStarted = true
				const start = time - delta
				for (
					let current = Math.max(0, start - CATCH_UP_SECONDS);
					current < start;
					current += CATCH_UP_STEP_SECONDS
				) {
					advance({ delta: CATCH_UP_STEP_SECONDS, time: current })
				}
			}
			advance({ delta, time })
		},
	}
}

export function drawBead({
	bead: { radius, x, y },
	context,
	sprite,
	stretch = 1,
}: {
	bead: Bead
	context: CanvasRenderingContext2D
	sprite: HTMLCanvasElement
	/** Drops grow longer as they run faster. */
	stretch?: number
}) {
	const width = (radius * 3) / Math.sqrt(stretch)
	const height = radius * 3 * stretch
	context.drawImage(sprite, x - width / 2, y - height / 2, width, height)
}

function absorbBeads({
	beads,
	createRestingBead,
	runner,
}: {
	beads: RestingBead[]
	createRestingBead: () => RestingBead
	runner: Runner
}): RestingBead[] {
	return beads.flatMap((bead) => {
		if (!isTouching(runner, bead)) return [bead]
		takeIn(runner, bead)
		// Mist gathers into another one, somewhere else.
		return bead.targetRadius > 0 ? [createRestingBead()] : []
	})
}

function absorbRunners({
	runner,
	runners,
}: {
	runner: Runner
	runners: readonly Runner[]
}): Runner {
	for (const other of runners) {
		if (other === runner || other.radius === 0) continue
		if (other.radius > runner.radius || !isTouching(runner, other)) continue
		takeIn(runner, other)
		other.radius = 0
	}
	return runner
}

/** The glass grips a little more in some places than others. */
function getGrip({ unit, x, y }: Point & { unit: number }): number {
	const across = x / unit
	const down = y / unit
	return (
		GRIP_RADIUS *
		unit *
		(1 +
			0.13 * Math.sin(across * 0.031 + down * 0.043) +
			0.1 * Math.sin(down * 0.127 + across * 0.05))
	)
}

/** How much mist there is to take in. Below 0, a drop loses water instead. */
function getMoisture({ unit, x, y }: Point & { unit: number }): number {
	const across = x / unit
	const down = y / unit
	return (
		0.35 +
		0.75 *
			Math.sin(down * 0.021 + across * 0.013) *
			Math.sin(down * 0.0083 - across * 0.029 + 1)
	)
}

const isTouching = (runner: Runner, bead: Bead): boolean =>
	Math.abs(bead.x - runner.x) < runner.radius + bead.radius &&
	Math.hypot(bead.x - runner.x, bead.y - runner.y) <
		runner.radius + bead.radius &&
	// It has only just left the ones above it behind.
	bead.y > runner.y - runner.radius * 0.5

/** Some water always stays behind, and breaks up into beads. */
function leaveBead({
	from,
	random,
	runner,
	unit,
}: {
	from: Point
	random: () => number
	runner: Runner
	unit: number
}): null | RestingBead {
	runner.nextBeadIn -= runner.y - from.y
	if (runner.nextBeadIn > 0) return null
	runner.nextBeadIn = (9 + random() ** 2 * 46) * unit
	const radius = runner.radius * (0.14 + random() * 0.24)
	runner.radius = Math.cbrt(runner.radius ** 3 - radius ** 3)
	return {
		radius,
		rate: radius / TRAIL_BEAD_SECONDS,
		targetRadius: 0,
		x: from.x + (random() - 0.5) * runner.radius * 0.7,
		y: from.y - runner.radius * 1.6,
	}
}

function moveRunner({
	delta,
	runner,
	unit,
}: {
	delta: number
	runner: Runner
	unit: number
}): Runner {
	const grip = getGrip({ unit, x: runner.x, y: runner.y })
	if (!runner.isRunning) {
		const rate = runner.isSwelling ? SWELL_PER_SECOND : CONDENSATION_PER_SECOND
		runner.radius += rate * unit * delta
		runner.isRunning = runner.radius > grip * SET_OFF_SCALE
		return runner
	}
	runner.isSwelling = false
	const pull = (runner.radius / grip) ** 2 - 0.86
	const targetSpeed = clamp(pull * SPEED_SCALE, 0, TOP_SPEED) * unit
	// Heavier drops get going, and slow down, more gradually.
	runner.speed = lerp(runner.speed, targetSpeed, 1 - Math.exp(-2.4 * delta))
	if (runner.speed < 0.8 * unit && targetSpeed < unit) {
		runner.isRunning = false
		runner.speed = 0
		return runner
	}
	const distance = runner.speed * delta
	const wander =
		0.1 * Math.sin(runner.y / (31 * unit) + runner.x / (17 * unit)) +
		0.07 * Math.sin(runner.y / (12 * unit) + runner.x / (7 * unit))
	runner.slope = lerp(
		runner.slope,
		wander,
		1 - Math.exp(-distance / (STRAIGHTEN_DISTANCE * unit)),
	)
	runner.x += runner.slope * distance
	runner.y += distance
	const collected =
		getMoisture({ unit, x: runner.x, y: runner.y }) * COLLECTED_PER_UNIT
	runner.radius = Math.min(
		LARGEST_RADIUS * unit,
		runner.radius + collected * distance,
	)
	return runner
}

/** Two drops become one, which leans toward where the other one was. */
function takeIn(runner: Runner, bead: Bead): Runner {
	const volume = runner.radius ** 3
	const added = bead.radius ** 3
	const share = added / (volume + added)
	const offset = clamp((bead.x - runner.x) / runner.radius, -1, 1)
	runner.slope += offset * VEER * Math.cbrt(share)
	runner.x = lerp(runner.x, bead.x, share)
	runner.radius = Math.cbrt(volume + added)
	return runner
}

function wipeTrail({
	context,
	from,
	runner: { radius, strength, x, y },
	unit,
}: {
	context: CanvasRenderingContext2D
	from: Point
	runner: Runner
	unit: number
}) {
	// Water never spreads evenly behind a drop.
	const spread =
		1 + 0.22 * Math.sin(y / (8.5 * unit) + Math.sin(y / (19 * unit)))
	// Each step overlaps the ones before it, so it only does its share.
	const overlap = Math.min(1, (y - from.y) / (radius * 1.2))
	const share = 1 - (1 - strength) ** overlap
	context.globalCompositeOperation = 'destination-out'
	context.lineCap = 'round'
	for (const { alpha, scale } of TRAIL_WIPES) {
		context.globalAlpha = alpha * share
		context.lineWidth = radius * scale * spread
		context.beginPath()
		context.moveTo(from.x, from.y)
		context.lineTo(x, y)
		context.stroke()
	}
}
