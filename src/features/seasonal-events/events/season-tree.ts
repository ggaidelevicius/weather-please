import type { SceneStage } from '../scene-kit/scene'
import type { SeasonLook } from './season-looks'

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
import {
	FLAME_LEVEL,
	LANTERN_LIGHT,
	type SeasonLantern,
} from './season-lantern'
import { createSeasonLayer } from './season-layer'

export type SeasonTree = {
	draw: (params: { context: CanvasRenderingContext2D; time: number }) => void
}

export type SeasonTreePlacement = {
	size: number
	/** Where the trunk meets the ground. */
	x: number
	y: number
}

type Limb = {
	angle: number
	depth: number
	length: number
	/** How far the limb bends over its whole length. */
	turn: number
	width: number
	x: number
	y: number
}

/** One nearly straight piece of a limb. */
type LimbSegment = {
	/** 0 for the trunk, rising with each fork. */
	depth: number
	endWidth: number
	endX: number
	endY: number
	startWidth: number
	startX: number
	startY: number
}

type Point = { x: number; y: number }

// The tree is grown from a fixed seed, so it is the same tree all year.
const TREE_SEED = 12
const LEAF_LAYERS = [0, 1, 2]
/** How far the roots reach below the bottom of the trunk. */
const ROOT_MARGIN = 4
const SWING_LIMB_SEGMENTS = 6
const SHADOW: Color = [0, 0, 0]
const SNOW_SHADE = toRgb('#7f97b8')
const SNOW_LIT = toRgb('#e6effb')
const STROKES_PER_SLICE = 400
const LEAVES_PER_SLICE = 400

export function* createSeasonTree({
	lantern,
	look,
	placement,
	stage,
}: {
	lantern: null | SeasonLantern
	look: SeasonLook
	placement: SeasonTreePlacement
	stage: SceneStage
}): Generator<undefined, SeasonTree, undefined> {
	const { size } = placement
	const box = { height: size * 1.25, width: size * 2.1 }
	const root = { x: box.width / 2, y: box.height - ROOT_MARGIN }
	const { segments, swingLimb, twigs } = growLimbs({ root, size })
	yield
	const swingHook = findSwingHook({ root, size, swingLimb })

	const wood = createSeasonLayer({ ...box, pixelRatio: stage.pixelRatio })
	paintRoots({ bark: look.bark, context: wood.context, root, size })
	yield* paintLimbs({ context: wood.context, look, segments, stage })
	if (lantern) {
		yield* paintLanternLight({
			context: wood.context,
			flame: {
				x: root.x + lantern.x - placement.x,
				y: root.y + lantern.y - lantern.height * FLAME_LEVEL - placement.y,
			},
			segments,
			size,
			stage,
		})
	}

	const foliage: HTMLCanvasElement[] = []
	if (look.leaves) {
		for (const layerIndex of LEAF_LAYERS) {
			const layer = createSeasonLayer({ ...box, pixelRatio: stage.pixelRatio })
			yield* paintLeaves({
				context: layer.context,
				layerIndex,
				leaves: look.leaves,
				light: look.light,
				root,
				size,
				stage,
				twigs,
			})
			foliage.push(layer.canvas)
		}
	}

	return {
		draw: ({ context, time }) => {
			const drawSwaying = (
				canvas: HTMLCanvasElement | undefined,
				amplitude: number,
				phase: number,
			) => {
				if (!canvas) return
				const gust =
					Math.sin(time * 0.9 + phase) + 0.5 * Math.sin(time * 2.3 + phase * 3)
				context.save()
				context.translate(placement.x, placement.y)
				// A slant leaves the roots still and moves the crown the most.
				context.transform(1, 0, -gust * amplitude, 1, 0, 0)
				context.drawImage(canvas, -root.x, -root.y, box.width, box.height)
				context.restore()
			}
			drawSwaying(wood.canvas, 0.0022, 0)
			drawSwaying(foliage[0], 0.004, 0.2)
			drawSwing({
				context,
				look,
				size,
				time,
				unit: stage.unit,
				x: placement.x + swingHook.x - root.x,
				y: placement.y + swingHook.y - root.y,
			})
			drawSwaying(foliage[1], 0.006, 0.5)
			drawSwaying(foliage[2], 0.009, 0.9)
		},
	}
}

function drawSwing({
	context,
	look,
	size,
	time,
	unit,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	look: SeasonLook
	size: number
	time: number
	unit: number
	x: number
	y: number
}) {
	const { bark, barkRim, hasSnow } = look
	const ropeLength = size * 0.2
	const ropeX = size * 0.034
	const seatX = size * 0.055
	context.save()
	context.translate(x, y)
	context.rotate(Math.sin(time * 1.05) * (hasSnow ? 0.018 : 0.075))
	context.strokeStyle = hasSnow
		? '#1a2233'
		: toCss(mixColors(toRgb(bark), toRgb(barkRim), 0.25))
	context.lineWidth = Math.max(0.8, 1.1 * unit)
	context.beginPath()
	context.moveTo(-ropeX, -2)
	context.lineTo(-ropeX, ropeLength)
	context.moveTo(ropeX, 0)
	context.lineTo(ropeX, ropeLength)
	context.stroke()
	context.fillStyle = bark
	context.fillRect(-seatX, ropeLength - 1, seatX * 2, 3.2 * unit)
	// Light along the seat, or a little snow lying on it.
	context.fillStyle = toCss(toRgb(barkRim), 0.9)
	context.fillRect(
		-seatX,
		ropeLength - (hasSnow ? 3 : 1.4),
		seatX * 2,
		hasSnow ? 2.4 : 0.9,
	)
	context.restore()
}

/** The swing hangs from the lowest limb on the left. */
function findSwingHook({
	root,
	size,
	swingLimb,
}: {
	root: Point
	size: number
	swingLimb: readonly LimbSegment[]
}): Point {
	const idealX = root.x - size * 0.27
	const segment = swingLimb.reduce((nearest, candidate) =>
		Math.abs(candidate.endX - idealX) < Math.abs(nearest.endX - idealX)
			? candidate
			: nearest,
	)
	return { x: segment.endX, y: segment.endY + segment.startWidth * 0.3 }
}

/** Limbs that bend, taper, and run into each other without joints. */
function growLimbs({ root, size }: { root: Point; size: number }): {
	segments: LimbSegment[]
	swingLimb: LimbSegment[]
	/** Points along the outer twigs, for leaves to gather around. */
	twigs: Point[]
} {
	const random = createRandom(TREE_SEED)
	const segments: LimbSegment[] = []
	const twigs: Point[] = []

	const growLimb = ({ angle, depth, length, turn, width, ...start }: Limb) => {
		const isTrunk = depth === 0
		const steps = depth < 2 ? 9 : depth < 5 ? 6 : 4
		const endWidth = width * (isTrunk ? 0.74 : 0.6)
		const kink = (random() - 0.5) * 0.2
		const sprouts: (Point & { angle: number; width: number })[] = []
		let { x, y } = start
		let heading = angle
		for (let step = 0; step < steps; step += 1) {
			const progress = step / steps
			const startWidth = lerp(width, endWidth, progress)
			heading +=
				(turn * (1.6 - 1.2 * progress)) / steps +
				((random() - 0.5) * 0.24 + kink * Math.cos(progress * 5)) /
					(isTrunk ? 3 : 1.2)
			const endX = x + (Math.cos(heading) * length) / steps
			const endY = y + (Math.sin(heading) * length) / steps
			segments.push({
				depth,
				endWidth: lerp(width, endWidth, progress + 1 / steps),
				endX,
				endY,
				startWidth,
				startX: x,
				startY: y,
			})
			x = endX
			y = endY
			const canSprout = depth > 0 && depth < 7 && step > 0 && step < steps - 1
			if (canSprout && random() < 0.36) {
				sprouts.push({ angle: heading, width: startWidth, x, y })
			}
			if (depth > 4) twigs.push({ x, y })
		}

		for (const sprout of sprouts) {
			const side = random() > 0.5 ? 1 : -1
			const sproutTurn = side * (0.5 + random() * 0.5)
			const sproutLength = length * (0.36 + random() * 0.22)
			growLimb({
				...sprout,
				depth: depth + 2,
				length: sproutLength,
				turn: sproutTurn,
				width: sprout.width * 0.42,
			})
		}
		if (depth >= 8 || endWidth < 0.34) return

		const forks = isTrunk ? 4 : random() < 0.2 ? 3 : 2
		for (let fork = 0; fork < forks; fork += 1) {
			const side = (fork / (forks - 1)) * 2 - 1
			const upwards = -Math.PI / 2 - heading
			const spread =
				side * (isTrunk ? 0.78 : 0.4 + random() * 0.34) +
				(random() - 0.5) * 0.2 +
				upwards * (depth < 3 ? 0.1 : -0.02)
			const forkLength = length * (isTrunk ? 0.92 : 0.7 + random() * 0.17)
			growLimb({
				angle: heading + spread * 0.22,
				depth: depth + 1,
				length: forkLength,
				turn: spread * 0.85,
				width: endWidth * (forks > 2 ? 0.66 : 0.76),
				x,
				y,
			})
		}
	}

	// One long, low limb, for the swing.
	growLimb({
		angle: -Math.PI * 0.72,
		depth: 4,
		length: size * 0.27,
		turn: -0.62,
		width: size * 0.024,
		x: root.x - size * 0.012,
		y: root.y - size * 0.2,
	})
	const swingLimb = segments.slice(0, SWING_LIMB_SEGMENTS)
	growLimb({
		...root,
		angle: -Math.PI / 2 - 0.05,
		depth: 0,
		length: size * 0.235,
		turn: 0.03,
		width: size * 0.072,
	})
	return { segments, swingLimb, twigs }
}

/** Bark: fine strokes along each limb, brighter towards the light. */
function* paintBark({
	bark,
	context,
	light,
	random,
	rim,
	segments,
	strokeScale,
}: {
	bark: Color
	context: CanvasRenderingContext2D
	light: SeasonLook['light']
	random: () => number
	rim: Color
	segments: readonly LimbSegment[]
	strokeScale: number
}): Generator<undefined, void, undefined> {
	const crevice = toCss(mixColors(bark, SHADOW, 0.5), 0.5)
	let strokeCount = 0
	for (const segment of segments) {
		const { endWidth, endX, endY, startWidth, startX, startY } = segment
		if (startWidth < 1.6) continue
		const length = getLength(segment) || 1
		const alongX = (endX - startX) / length
		const alongY = (endY - startY) / length
		const acrossX = -alongY
		const acrossY = alongX
		const facing = acrossX * light[0] + acrossY * light[1]
		const strokes = startWidth * length * 0.3
		for (let index = 0; index < strokes; index += 1) {
			strokeCount += 1
			if (strokeCount % STROKES_PER_SLICE === 0) yield
			const progress = random()
			const offset = (random() * 2 - 1) * 0.86
			const brightness = clamp(
				offset * facing * 1.15 + (random() - 0.62) * 0.35,
			)
			const halfWidth = lerp(startWidth, endWidth, progress) / 2
			const x =
				startX + alongX * length * progress + acrossX * offset * halfWidth
			const y =
				startY + alongY * length * progress + acrossY * offset * halfWidth
			const reach = (1.5 + random() * 4.5) * strokeScale
			context.strokeStyle =
				brightness > 0.08 ? toCss(rim, brightness * 0.8) : crevice
			context.lineWidth = 0.45 + random() * 0.5
			context.beginPath()
			context.moveTo(x, y)
			context.lineTo(
				x + alongX * reach + acrossX * (random() - 0.5) * 1.2,
				y + alongY * reach + acrossY * (random() - 0.5) * 1.2,
			)
			context.stroke()
		}
	}
}

/** Bark on the side of the lantern, lit from below. */
function* paintLanternLight({
	context,
	flame,
	segments,
	size,
	stage,
}: {
	context: CanvasRenderingContext2D
	flame: Point
	segments: readonly LimbSegment[]
	size: number
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const random = createRandom(71)
	const reach = size * 0.42
	let strokeCount = 0
	for (const segment of segments) {
		const { endWidth, endX, endY, startWidth, startX, startY } = segment
		if (startWidth < 1.6) continue
		const towardsX = flame.x - (startX + endX) / 2
		const towardsY = flame.y - (startY + endY) / 2
		const distance = Math.hypot(towardsX, towardsY)
		if (distance > reach) continue
		const length = getLength(segment) || 1
		const alongX = (endX - startX) / length
		const alongY = (endY - startY) / length
		const facing = (-alongY * towardsX + alongX * towardsY) / distance
		const nearness = (1 - distance / reach) ** 1.3
		const strokes = startWidth * length * 0.42
		for (let index = 0; index < strokes; index += 1) {
			strokeCount += 1
			if (strokeCount % STROKES_PER_SLICE === 0) yield
			const progress = random()
			const offset = (random() * 2 - 1) * 0.92
			const brightness =
				clamp(offset * facing * 1.1 + (random() - 0.6) * 0.3) * nearness
			if (brightness < 0.03) continue
			const halfWidth = lerp(startWidth, endWidth, progress) / 2
			const x =
				startX + alongX * length * progress - alongY * offset * halfWidth
			const y =
				startY + alongY * length * progress + alongX * offset * halfWidth
			const strokeLength = (1.5 + random() * 4) * stage.unit ** 0.5
			context.strokeStyle = toCss(LANTERN_LIGHT, brightness * 0.85)
			context.lineWidth = 0.45 + random() * 0.5
			context.beginPath()
			context.moveTo(x, y)
			context.lineTo(x + alongX * strokeLength, y + alongY * strokeLength)
			context.stroke()
		}
	}
}

function* paintLeaves({
	context,
	layerIndex,
	leaves,
	light,
	root,
	size,
	stage,
	twigs,
}: {
	context: CanvasRenderingContext2D
	/** Later layers are nearer, looser, and a little brighter. */
	layerIndex: number
	leaves: NonNullable<SeasonLook['leaves']>
	light: SeasonLook['light']
	root: Point
	size: number
	stage: SceneStage
	twigs: readonly Point[]
}): Generator<undefined, void, undefined> {
	const random = createRandom(60 + layerIndex)
	const colors = leaves.colors.map(toRgb)
	const count =
		(leaves.count / LEAF_LAYERS.length) * (stage.isCompact ? 0.6 : 1)
	const clusterRadius = size * (0.034 + 0.012 * layerIndex)
	const crownY = root.y - size * 0.66
	const leafScale = stage.unit ** 0.5
	for (let index = 0; index < count; index += 1) {
		if (index % LEAVES_PER_SLICE === 0) yield
		const twig = twigs[Math.floor(random() * twigs.length)]
		const angle = random() * TAU
		const distance = Math.sqrt(random()) * clusterRadius
		const x = twig.x + Math.cos(angle) * distance
		const y = twig.y + Math.sin(angle) * distance * 0.8
		// Light falls across the whole crown, and again across each cluster.
		const clusterLight =
			(Math.cos(angle) * light[0] + Math.sin(angle) * light[1]) *
			(distance / clusterRadius)
		const crownLight =
			((x - root.x) * light[0] + (y - crownY) * light[1]) / (size * 0.42)
		const tone =
			clamp(
				0.4 +
					crownLight * 0.34 +
					clusterLight * 0.22 +
					(random() - 0.5) * 0.34 +
					layerIndex * 0.06,
			) * 2.999
		const colorIndex = Math.floor(tone)
		context.fillStyle = toCss(
			mixColors(colors[colorIndex], colors[colorIndex + 1], tone - colorIndex),
			0.94,
		)
		context.beginPath()
		context.ellipse(
			x,
			y,
			(1 + random() * 1.15) * leafScale,
			(0.65 + random() * 0.65) * leafScale,
			random() * 3,
			0,
			TAU,
		)
		context.fill()
	}
}

function* paintLimbs({
	context,
	look,
	segments,
	stage,
}: {
	context: CanvasRenderingContext2D
	look: SeasonLook
	segments: readonly LimbSegment[]
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const random = createRandom(5)
	const bark = toRgb(look.bark)
	const rim = toRgb(look.barkRim)
	context.lineCap = 'round'
	for (const [index, segment] of segments.entries()) {
		if (index % STROKES_PER_SLICE === 0) yield
		context.strokeStyle = toCss(
			mixColors(bark, rim, clamp(segment.depth * 0.022)),
		)
		context.lineWidth = Math.max(
			0.45,
			(segment.startWidth + segment.endWidth) / 2,
		)
		context.beginPath()
		context.moveTo(segment.startX, segment.startY)
		context.lineTo(segment.endX, segment.endY)
		context.stroke()
	}
	yield* paintBark({
		bark,
		context,
		light: look.light,
		random,
		rim,
		segments,
		strokeScale: stage.unit ** 0.5,
	})
	if (look.hasSnow) {
		yield* paintSnowOnLimbs({ context, random, segments })
	} else {
		yield* paintTwigLight({ context, light: look.light, rim, segments })
	}
}

/** Roots, spreading into the ground. */
function paintRoots({
	bark,
	context,
	root,
	size,
}: {
	bark: string
	context: CanvasRenderingContext2D
	root: Point
	size: number
}) {
	context.strokeStyle = bark
	context.lineCap = 'round'
	context.lineWidth = size * 0.017
	for (let index = -3; index <= 3; index += 1) {
		context.beginPath()
		context.moveTo(root.x + index * size * 0.009, root.y - size * 0.055)
		context.quadraticCurveTo(
			root.x + index * size * 0.012,
			root.y - size * 0.01,
			root.x + index * size * 0.024,
			root.y + 3,
		)
		context.stroke()
	}
}

/** Snow settles along the top of limbs, and more on the level ones. */
function* paintSnowOnLimbs({
	context,
	random,
	segments,
}: {
	context: CanvasRenderingContext2D
	random: () => number
	segments: readonly LimbSegment[]
}): Generator<undefined, void, undefined> {
	for (const [index, segment] of segments.entries()) {
		if (index % STROKES_PER_SLICE === 0) yield
		const levelness = getLevelness(segment)
		if (random() > 0.25 + levelness) continue
		const { endX, endY, startWidth, startX, startY } = segment
		const brightness = clamp(levelness * 0.7 + random() * 0.4)
		const lift = startWidth * 0.36 + 0.2
		context.strokeStyle = toCss(
			mixColors(SNOW_SHADE, SNOW_LIT, brightness),
			0.9,
		)
		context.lineWidth =
			clamp(startWidth * 0.5, 0.5, 2.7) * (0.6 + levelness * 0.5)
		context.beginPath()
		context.moveTo(startX, startY - lift)
		context.lineTo(endX, endY - lift)
		context.stroke()
	}
}

/** A thin edge of light on twigs too small for bark. */
function* paintTwigLight({
	context,
	light,
	rim,
	segments,
}: {
	context: CanvasRenderingContext2D
	light: SeasonLook['light']
	rim: Color
	segments: readonly LimbSegment[]
}): Generator<undefined, void, undefined> {
	const offsetX = light[0] * 0.4
	const offsetY = light[1] * 0.4
	context.lineWidth = 0.4
	for (const [index, segment] of segments.entries()) {
		if (index % STROKES_PER_SLICE === 0) yield
		const { endX, endY, startWidth, startX, startY } = segment
		if (startWidth > 1.6 || startWidth <= 0.5) continue
		context.strokeStyle = toCss(
			rim,
			0.3 * clamp(0.5 + getLevelness(segment) * light[1] * -0.6),
		)
		context.beginPath()
		context.moveTo(startX + offsetX, startY + offsetY)
		context.lineTo(endX + offsetX, endY + offsetY)
		context.stroke()
	}
}

const getLength = ({ endX, endY, startX, startY }: LimbSegment) =>
	Math.hypot(endX - startX, endY - startY)

/** 0 for an upright piece of limb, and 1 for a level one. */
const getLevelness = (segment: LimbSegment) =>
	Math.abs(segment.endX - segment.startX) / (getLength(segment) || 1)
