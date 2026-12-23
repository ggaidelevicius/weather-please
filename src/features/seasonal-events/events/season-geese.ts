import type { SceneStage } from '../scene-kit/scene'

import {
	type Color,
	createRandom,
	createVerticalGradient,
	fillCircle,
	lerp,
	mixColors,
	smoothstep,
	TAU,
	toCss,
} from '../scene-kit/drawing'

type Goose = {
	/** Places in the flock, in body lengths behind and beside the leader. */
	behind: number
	beside: number
	pace: number
	phase: number
	size: number
	wander: number
}

/** In body lengths: towards the tail, upwards, and towards the viewer. */
type Point = readonly [back: number, up: number, near: number]

type ScreenPoint = readonly [x: number, y: number]

type Wing = {
	arm: Color
	hand: Color
	/** From the shoulder to the wing tip. */
	leadingEdge: readonly ScreenPoint[]
	/** From the wing tip, past the spread feathers, to the body. */
	trailingEdge: readonly ScreenPoint[]
}

const GOOSE_SEED = 19
const BODY_LENGTH = 15
const NEAR_ARM_COUNT = 5
const FAR_ARM_COUNT = 7
const BEAT_SPEED = 4.6

// They fly to the left and a little towards the viewer, who looks up at them.
const TURN = 0.52
// A V turned that far would look lopsided.
const FLOCK_TURN = 0.16
// Seen from below, a bird coming closer looks as if it is climbing.
const LEVELLING = -0.19
const LOOK_UP = 0.46

// Mostly silhouettes, so they stay in the distance.
const SHADE: Color = [11, 9, 13]
const LIT: Color = [58, 41, 39]
const RIM = '#d08c5f'
const CHEEK = '#d9b195'

// The side of a goose, from the bill to the tail.
const PROFILE: readonly (readonly [
	back: number,
	top: number,
	bottom: number,
])[] = [
	[-0.5, 0.006, -0.01],
	[-0.465, 0.02, -0.018],
	[-0.43, 0.044, -0.022],
	[-0.39, 0.05, -0.026],
	[-0.345, 0.036, -0.027],
	[-0.28, 0.025, -0.024],
	[-0.18, 0.03, -0.032],
	[-0.09, 0.055, -0.065],
	[0.01, 0.089, -0.121],
	[0.13, 0.095, -0.135],
	[0.25, 0.078, -0.108],
	[0.35, 0.048, -0.056],
	[0.43, 0.029, -0.016],
	[0.54, 0.018, 0.002],
]

const ARM_LENGTH = 0.36
const HAND_LENGTH = 0.52
// Along the hand and back from its front edge: feather tips and gaps in turn.
const FEATHERS: readonly (readonly [along: number, back: number])[] = [
	[1, 0.012],
	[0.86, 0.03],
	[0.95, 0.062],
	[0.79, 0.066],
	[0.86, 0.108],
	[0.7, 0.1],
	[0.74, 0.142],
	[0.6, 0.138],
]

/** A skein of geese crossing in a loose V, each beating just after the last. */
export function createGeese({
	height,
	isCompact,
	unit,
	width,
}: SceneStage): (
	params: Readonly<{ context: CanvasRenderingContext2D; time: number }>,
) => void {
	const length = BODY_LENGTH * unit
	const geese = createFlock()
	return ({ context, time }) => {
		const progress = ((time + 14) * 0.013) % 1.5
		const leaderX = lerp(width + length * 2, -length * 13, progress / 1.2)
		const leaderY = height * (isCompact ? 0.07 : 0.2) + progress * 24
		context.lineCap = 'round'
		context.lineJoin = 'round'
		for (const goose of geese) {
			const sway = time * 0.31 + goose.wander
			const [x, y] = projectTurned(FLOCK_TURN, [
				goose.behind + Math.sin(sway) * 0.09,
				Math.sin(time * 0.4 - goose.behind * 0.3) * 0.12,
				goose.beside + Math.sin(sway * 1.3 + 2) * 0.08,
			])
			context.save()
			context.translate(leaderX + x * length, leaderY + y * length)
			context.rotate(LEVELLING)
			context.scale(length * goose.size, length * goose.size)
			drawGoose({
				context,
				phase: time * BEAT_SPEED * goose.pace + goose.phase,
			})
			context.restore()
		}
		context.globalAlpha = 1
	}
}

function createFlock(): Goose[] {
	const random = createRandom(GOOSE_SEED)
	const createGoose = (rank: number, side: number): Goose => ({
		behind: rank * 1.2 + (rank ? (random() - 0.5) * 0.3 : 0),
		beside: side * (rank * 1.24 + (rank ? (random() - 0.5) * 0.24 : 0)),
		pace: 0.98 + random() * 0.04,
		phase: -rank * 0.8 + side * 0.3 + random() * 0.4,
		// The far side of the flock looks slightly smaller.
		size: 0.96 + random() * 0.08 + side * rank * 0.008,
		wander: random() * TAU,
	})
	const createArm = (count: number, side: number) =>
		Array.from({ length: count }, (_, index) => createGoose(index + 1, side))
	return [
		...createArm(FAR_ARM_COUNT, -1).toReversed(),
		createGoose(0, 0),
		...createArm(NEAR_ARM_COUNT, 1),
	]
}

/** `side` is 1 for the wing nearer to the viewer, and -1 for the other. */
function createWing({ phase, side }: { phase: number; side: number }): Wing {
	// The hand follows the arm, and folds in on the way up.
	const armAngle = 0.14 + 0.52 * Math.cos(phase)
	const handAngle = 0.08 + 0.22 * Math.cos(phase) + 0.62 * Math.cos(phase - 0.8)
	const fold = smoothstep(-Math.sin(phase - 0.2))
	const handLength = HAND_LENGTH * (1 - 0.24 * fold)
	const sweep = 0.13 + 0.2 * fold
	// Air bends the back edge upwards on the way down, and downwards on the way up.
	const flex = 0.4 * Math.sin(phase)

	const getArmPoint = (along: number, back: number): Point => [
		-0.02 - (0.055 + 0.03 * fold) * smoothstep(along) + back,
		0.045 + Math.sin(armAngle) * ARM_LENGTH * along + back * flex * along * 0.6,
		side * (0.045 + Math.cos(armAngle) * ARM_LENGTH * along),
	]
	const [wristBack, wristUp, wristNear] = getArmPoint(1, 0)
	const getHandPoint = (along: number, back: number): Point => [
		wristBack + sweep * along ** 1.7 + back,
		wristUp + Math.sin(handAngle) * handLength * along + back * flex,
		wristNear + side * Math.cos(handAngle) * handLength * along,
	]
	return {
		arm: getWingColor({ angle: armAngle, side }),
		hand: getWingColor({ angle: handAngle, side }),
		leadingEdge: [
			getArmPoint(0, 0),
			getArmPoint(0.5, -0.008),
			getArmPoint(1, 0),
			getHandPoint(0.35, 0),
			getHandPoint(0.7, 0),
			getHandPoint(1, 0),
		].map(project),
		trailingEdge: [
			...FEATHERS.map(([along, back]) => getHandPoint(along, back)),
			getHandPoint(0.3, 0.165),
			getArmPoint(1, 0.185),
			getArmPoint(0.5, 0.195),
			getArmPoint(0, 0.25),
		].map(project),
	}
}

function drawBody(context: CanvasRenderingContext2D) {
	const top = PROFILE.map(([back, up]) => project([back, up, 0]))
	const bottom = PROFILE.map(([back, , down]) => project([back, down, 0]))
	context.fillStyle = createVerticalGradient({
		bottom: 0.1,
		context,
		stops: [
			[0, toCss(SHADE)],
			[0.45, toCss(mixColors(SHADE, LIT, 0.15))],
			[1, toCss(mixColors(SHADE, LIT, 0.85))],
		],
		top: -0.06,
	})
	context.beginPath()
	context.moveTo(...top[0])
	traceCurve(context, top)
	traceCurve(context, bottom.toReversed())
	context.closePath()
	context.fill()

	// The low sun is ahead of them, so it catches the throat and breast.
	context.globalAlpha = 0.22
	context.strokeStyle = RIM
	context.lineWidth = 0.014
	context.beginPath()
	context.moveTo(...bottom[4])
	traceCurve(context, bottom.slice(4, 10))
	context.stroke()
	context.globalAlpha = 0.3
	context.fillStyle = CHEEK
	fillCircle(context, ...project([-0.388, -0.002, 0]), 0.015)
	context.globalAlpha = 1
}

/** Draws in body lengths, around the middle of the back. */
function drawGoose({
	context,
	phase: steadyPhase,
}: {
	context: CanvasRenderingContext2D
	phase: number
}) {
	// The downstroke takes a little longer than the upstroke.
	const phase = steadyPhase - 0.22 * Math.sin(steadyPhase)
	// Each downstroke lifts the body.
	context.translate(0, 0.035 * Math.cos(phase))
	drawWing({ context, wing: createWing({ phase, side: -1 }) })
	drawWing({ context, wing: createWing({ phase, side: 1 }) })
	drawBody(context)
}

function drawWing({
	context,
	wing: { arm, hand, leadingEdge, trailingEdge },
}: {
	context: CanvasRenderingContext2D
	wing: Wing
}) {
	const shoulder = leadingEdge[0]
	const tip = leadingEdge[leadingEdge.length - 1]
	const fill = context.createLinearGradient(...shoulder, ...tip)
	fill.addColorStop(0, toCss(arm))
	fill.addColorStop(0.35, toCss(arm))
	fill.addColorStop(0.6, toCss(hand))
	// Flight feathers are darkest at the ends.
	fill.addColorStop(1, toCss(mixColors(hand, SHADE, 0.6)))
	context.fillStyle = fill
	context.beginPath()
	context.moveTo(...shoulder)
	traceCurve(context, leadingEdge)
	for (const point of trailingEdge.slice(0, FEATHERS.length)) {
		context.lineTo(...point)
	}
	traceCurve(context, trailingEdge.slice(FEATHERS.length - 1))
	context.closePath()
	context.fill()

	context.globalAlpha = 0.14
	context.strokeStyle = RIM
	context.lineWidth = 0.012
	context.beginPath()
	context.moveTo(...shoulder)
	traceCurve(context, leadingEdge)
	context.stroke()
	context.globalAlpha = 1
}

/** Sunset lights the wings from underneath, wherever that side is showing. */
function getWingColor({ angle, side }: { angle: number; side: number }): Color {
	const facing = Math.sin(LOOK_UP + angle * side)
	return mixColors(SHADE, LIT, 0.3 * Math.max(0, facing))
}

const project = (point: Point) => projectTurned(TURN, point)

function projectTurned(turn: number, [back, up, near]: Point): ScreenPoint {
	const depth = near * Math.cos(turn) - back * Math.sin(turn)
	return [
		back * Math.cos(turn) + near * Math.sin(turn),
		-(up * Math.cos(LOOK_UP) + depth * Math.sin(LOOK_UP)),
	]
}

/** Runs a smooth line through the points, from wherever the path is now. */
function traceCurve(
	context: CanvasRenderingContext2D,
	points: readonly ScreenPoint[],
) {
	context.lineTo(...points[0])
	for (let index = 1; index < points.length - 1; index += 1) {
		const [x, y] = points[index]
		const [nextX, nextY] = points[index + 1]
		context.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2)
	}
	context.lineTo(...points[points.length - 1])
}
