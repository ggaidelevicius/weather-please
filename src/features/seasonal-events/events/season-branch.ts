import type { SceneStage } from '../scene-kit/scene'

import {
	clamp,
	type Color,
	createRandom,
	lerp,
	mixColors,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

export type Branch = {
	/** Each limb is a line of points, from its root to its tip. */
	limbs: BranchPoint[][]
	/** Points on the thin outer twigs, where leaves and blossom grow. */
	twigs: BranchPoint[]
}

export type BranchPoint = {
	angle: number
	/** 0 for the main limb, then one more for each fork. */
	depth: number
	width: number
	x: number
	y: number
}

type Limb = BranchPoint & {
	/** How far it turns between its root and its tip, in radians. */
	bend: number
	length: number
}

const TWIG_DEPTH = 2
const MAX_DEPTH = 4
const TWIG_COLOR_BLEND = 0.27
const DARK_GRAIN = 'rgba(3,4,7,.4)'

/** Grows the end of a branch, from a tree that stands outside the picture. */
export function growBranch({
	seed,
	stage,
}: {
	seed: number
	stage: SceneStage
}): Branch {
	const random = createRandom(seed)
	const branch: Branch = { limbs: [], twigs: [] }
	for (const limb of getMainLimbs(stage)) {
		growLimb({ branch, limb, random, unit: stage.unit })
	}
	return branch
}

export function paintBranch({
	bark,
	branch: { limbs },
	context,
	rim,
	unit,
}: {
	bark: string
	branch: Branch
	context: CanvasRenderingContext2D
	rim: string
	unit: number
}): void {
	const random = createRandom(3)
	const dark = toRgb(bark)
	const light = toRgb(rim)
	// Bare twigs catch some light, or they would vanish against the dark.
	const twigColor = toCss(mixColors(dark, light, TWIG_COLOR_BLEND))
	context.lineCap = 'round'
	for (const limb of limbs) {
		for (const [from, to] of getSegments(limb)) {
			context.strokeStyle = from.width < 2.4 * unit ? twigColor : bark
			context.lineWidth = Math.max(0.75 * unit, (from.width + to.width) / 2)
			strokeLine(context, from, to)
		}
	}
	for (const limb of limbs) {
		for (const [from, to] of getSegments(limb)) {
			paintLitEdge({ context, from, light, to, unit })
			if (from.width >= 3 * unit) {
				paintBark({ context, dark, from, light, random, to, unit })
			}
		}
	}
}

/** Which side of a limb faces up, as a sign along its normal. */
const getLitSide = ({ angle }: BranchPoint) => (Math.cos(angle) < 0 ? 1 : -1)

const getMainLimbs = ({ height, isCompact, unit, width }: SceneStage): Limb[] =>
	isCompact
		? [
				{
					angle: Math.PI - 0.16,
					bend: 0.1,
					depth: 0,
					length: 215,
					width: 6.5,
					x: width + 16,
					y: height * 0.012,
				},
			]
		: [
				{
					angle: Math.PI - 0.34,
					bend: 0.42,
					depth: 0,
					length: 450 * unit,
					width: 13 * unit,
					x: width + 34 * unit,
					y: height * 0.05,
				},
				{
					angle: Math.PI - 0.62,
					bend: 0.3,
					depth: 1,
					length: 200 * unit,
					width: 8 * unit,
					x: width + 34 * unit,
					y: height * 0.3,
				},
			]

const getSegments = (limb: readonly BranchPoint[]) =>
	limb.slice(1).map((to, index) => [limb[index], to] as const)

function growLimb({
	branch,
	limb,
	random,
	unit,
}: {
	branch: Branch
	limb: Limb
	random: () => number
	unit: number
}) {
	const { depth, length } = limb
	const points = traceLimb({ limb, random, unit })
	const lastIndex = points.length - 1
	branch.limbs.push(points)
	if (depth >= TWIG_DEPTH) {
		branch.twigs.push(...points.slice(Math.floor(lastIndex * 0.3)))
	}
	if (depth >= MAX_DEPTH || length < 16 * unit) return

	const isMain = depth === 0
	let side = random() > 0.5 ? 1 : -1
	let index = Math.round(lastIndex * (isMain ? 0.24 : 0.18))
	while (index < lastIndex) {
		// Twigs mostly take turns, left then right.
		side = random() < 0.78 ? -side : side
		const root = points[index]
		const angle = root.angle + side * (0.5 + random() * 0.42)
		const reach = 0.24 + (1 - index / lastIndex) * 0.34
		const twigLength = length * reach * (0.75 + random() * 0.5)
		const bend = -side * (0.25 + random() * 0.4)
		growLimb({
			branch,
			limb: {
				angle,
				bend,
				depth: depth + 1,
				length: twigLength,
				width: root.width * 0.56,
				x: root.x,
				y: root.y,
			},
			random,
			unit,
		})
		index += Math.max(2, Math.round((isMain ? 3.6 : 2.2) + random() * 2.6))
	}
}

function paintBark({
	context,
	dark,
	from,
	light,
	random,
	to,
	unit,
}: {
	context: CanvasRenderingContext2D
	dark: Color
	from: BranchPoint
	light: Color
	random: () => number
	to: BranchPoint
	unit: number
}) {
	const { angle, width } = from
	const litSide = getLitSide(from)
	for (let mark = 0; mark < width * 2.4; mark += 1) {
		const across = (random() - 0.5) * 0.86
		const along = random()
		const length = (2 + random() * 5) * unit
		const brightness = clamp(across * litSide * 1.1 + (random() - 0.5) * 0.5)
		const x = lerp(from.x, to.x, along) - Math.sin(angle) * across * width
		const y = lerp(from.y, to.y, along) + Math.cos(angle) * across * width
		context.lineWidth = (0.35 + random() * 0.5) * unit
		context.strokeStyle =
			brightness > 0.1
				? toCss(mixColors(dark, light, brightness), 0.5)
				: DARK_GRAIN
		strokeLine(
			context,
			{ x, y },
			{
				x: x + Math.cos(angle) * length,
				y: y + Math.sin(angle) * length + (random() - 0.5) * unit,
			},
		)
	}
}

function paintLitEdge({
	context,
	from,
	light,
	to,
	unit,
}: {
	context: CanvasRenderingContext2D
	from: BranchPoint
	light: Color
	to: BranchPoint
	unit: number
}) {
	const across = -Math.sin(from.angle) * getLitSide(from) * 0.36
	const down = Math.cos(from.angle) * getLitSide(from) * 0.36
	context.lineWidth = Math.min(0.9 * unit, from.width * 0.3)
	context.strokeStyle = toCss(
		light,
		0.42 * Math.abs(Math.cos(from.angle)) + 0.06,
	)
	strokeLine(
		context,
		{ x: from.x + across * from.width, y: from.y + down * from.width },
		{ x: to.x + across * to.width, y: to.y + down * to.width },
	)
}

function strokeLine(
	context: CanvasRenderingContext2D,
	from: { x: number; y: number },
	to: { x: number; y: number },
) {
	context.beginPath()
	context.moveTo(from.x, from.y)
	context.lineTo(to.x, to.y)
	context.stroke()
}

/** Walks from root to tip, wandering a little as real wood does. */
function traceLimb({
	limb: { angle, bend, depth, length, width, x, y },
	random,
	unit,
}: {
	limb: Limb
	random: () => number
	unit: number
}): BranchPoint[] {
	const stepCount = Math.max(5, Math.round(length / (7 * unit)))
	const stepLength = length / stepCount
	const kink = random() * TAU
	const tipWidth = Math.max(0.5 * unit, width * 0.32)
	const points: BranchPoint[] = []
	let point = { angle, x, y }
	for (let step = 0; step <= stepCount; step += 1) {
		const along = step / stepCount
		points.push({ ...point, depth, width: lerp(width, tipWidth, along ** 0.8) })
		const nextAngle =
			point.angle +
			bend / stepCount +
			(random() - 0.5) * (0.13 + depth * 0.05) +
			Math.sin(along * 9 + kink) * 0.035
		point = {
			angle: nextAngle,
			x: point.x + Math.cos(nextAngle) * stepLength,
			y: point.y + Math.sin(nextAngle) * stepLength,
		}
	}
	return points
}
