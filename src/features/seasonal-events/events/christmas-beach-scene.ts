import type { SceneMoment, SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	type ColorStop,
	createGlow,
	createLayer,
	createRandom,
	createStars,
	createVerticalGradient,
	drawGlow,
	drawStars,
	fillCircle,
	fillRidge,
	getHillNoise,
	type Layer,
	lerp,
	mixColors,
	smoothstep,
	TAU,
	toCss,
	toHex,
	toRgb,
} from '../scene-kit/drawing'
import { createWater } from '../scene-kit/water'
import { paintChristmasBeachSky } from './christmas-beach-sky'
import { growChristmasPine, type PineBulb } from './christmas-pine'
import { createChristmasSand } from './christmas-sand'
import { createChristmasSurf } from './christmas-surf'

type BeachLayout = {
	/** Scales everything on the sand, which is further away on small screens. */
	beachUnit: number
	/** How much of the dune has risen at `x`, from 0 to 1. */
	getDuneRise: (x: number) => number
	getDuneY: (x: number) => number
	getShoreY: (x: number) => number
	horizon: number
	/** Height of the shoreline at each edge, as a part of the stage height. */
	shoreEnds: readonly [left: number, right: number]
	treeHeight: number
	treeX: number
	/** Where the tree meets the sand. */
	treeY: number
}

type Moth = {
	flutterPhase: number
	range: number
	speed: number
	wanderPhase: number
}

type PaintParams = {
	context: CanvasRenderingContext2D
	layout: BeachLayout
	stage: SceneStage
}

type SkyStar = { color: string; size: number; x: number; y: number }

const COMPACT_BEACH_SCALE = 0.42
const LIGHTS_ON_SECONDS = 0.6
const MOTH_COUNT = 7

const STAR_WHITE = '#f3f6ff'
const CROSS_TILT = 0.3
// The Southern Cross and its two pointers.
const SOUTHERN_CROSS: readonly SkyStar[] = [
	{ color: STAR_WHITE, size: 1.25, x: 0, y: 62 },
	{ color: '#ffcfa2', size: 1.05, x: 0, y: -62 },
	{ color: STAR_WHITE, size: 1.15, x: -46, y: 8 },
	{ color: STAR_WHITE, size: 0.8, x: 38, y: -14 },
	{ color: STAR_WHITE, size: 0.42, x: 22, y: 16 },
	{ color: STAR_WHITE, size: 1.35, x: -176, y: 40 },
	{ color: STAR_WHITE, size: 1.2, x: -128, y: 52 },
]

const DUNE_GRASS_DARK = toRgb('#1b181f')
const DUNE_GRASS_LIT = toRgb('#7a5a50')
const TREE_GRASS_DARK = toRgb('#40312a')
const TREE_GRASS_LIT = toRgb('#e0ac6c')
const BLADES_PER_DUNE_TUFT = 13
const BLADES_PER_TREE_TUFT = 17
// `x` is a part of the tree's height; the rest are in beach units.
const TREE_TUFTS = [
	{ size: 13, x: -0.05, y: 4 },
	{ size: 12, x: -0.012, y: 7 },
	{ size: 10, x: 0.014, y: 6.5 },
	{ size: 14, x: 0.036, y: 8 },
	{ size: 9, x: 0.078, y: 3 },
]

/** Christmas in the south: a lit Norfolk pine on a beach after sunset. */
export function* createChristmasBeachScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, unit, width } = stage
	const layout = createLayout(stage)
	const { beachUnit, getShoreY, horizon, shoreEnds } = layout
	const { treeHeight, treeX, treeY } = layout

	const stars = createStars({ count: 190, depth: 0.6, seed: 77 })
	const crossStars = placeSouthernCross(stage)
	const starGlow = createGlow('#f2f5ff', 1.8)
	const warmGlow = createGlow('#ffb765', 0.9)
	const flameGlow = createGlow('#ffd9a0', 1.6)
	const moths = createMoths()

	const sky = createStageLayer(stage)
	yield* paintChristmasBeachSky({
		beachUnit,
		context: sky.context,
		horizon,
		stage,
	})
	yield
	const sand = yield* createChristmasSand({
		beachUnit,
		getShoreY,
		horizon,
		sky: sky.canvas,
		stage,
	})
	yield
	const dune = createStageLayer(stage)
	yield* paintDune({ context: dune.context, layout, stage })
	const tree = createStageLayer(stage)
	const bulbs = yield* paintTree({ context: tree.context, layout, stage })
	yield

	const water = createWater({ stage })
	const surf = createChristmasSurf({ beachUnit, horizon, shoreEnds, stage })

	const drawCross = (context: CanvasRenderingContext2D, time: number) => {
		for (const { color, size, x, y } of crossStars) {
			const alpha = 0.88 + 0.12 * Math.sin(time * 1.4 + x)
			drawGlow(context, starGlow, {
				alpha: 0.5 * alpha,
				radius: 6.5 * size * unit ** 0.5,
				x,
				y,
			})
			context.globalAlpha = alpha
			context.fillStyle = color
			fillCircle(context, x, y, 1.15 * size)
		}
	}

	const drawBulbs = (
		context: CanvasRenderingContext2D,
		{ age, time }: SceneMoment,
	) => {
		context.fillStyle = '#fff0cd'
		for (const { delay, nearness, phase, x, y } of bulbs) {
			const alpha =
				smoothstep((age - LIGHTS_ON_SECONDS - delay * 2.4) / 0.6) *
				(0.82 + 0.18 * Math.sin(time * 0.8 + phase)) *
				(0.4 + nearness * 0.6)
			if (alpha <= 0) continue
			drawGlow(context, warmGlow, {
				alpha: 0.5 * alpha,
				radius: 13 * unit,
				x,
				y,
			})
			context.globalAlpha = alpha
			fillCircle(context, x, y, 1.2 * unit)
		}
	}

	// A few moths, because it is summer.
	const drawMoths = (
		context: CanvasRenderingContext2D,
		{ brightness, time }: { brightness: number; time: number },
	) => {
		for (const { flutterPhase, range, speed, wanderPhase } of moths) {
			const flicker = 0.6 + 0.4 * Math.sin(time * 9 * speed + wanderPhase)
			drawGlow(context, flameGlow, {
				alpha: 0.55 * brightness * flicker,
				radius: 2.6 * unit,
				x:
					treeX +
					Math.sin(time * 0.23 * speed + wanderPhase) *
						treeHeight *
						0.36 *
						range +
					Math.sin(time * 1.7 + flutterPhase) * 5 * unit,
				y:
					treeY -
					treeHeight *
						(0.42 + 0.34 * Math.sin(time * 0.17 * speed + flutterPhase)) +
					Math.sin(time * 2.1 + wanderPhase) * 4 * unit,
			})
		}
	}

	return {
		dispose: () => {
			water.dispose()
			surf.dispose()
		},
		draw: ({ age, context, time }) => {
			context.drawImage(sky.canvas, 0, 0, width, height)
			drawStars({ alpha: 0.6, context, stage, stars, time })
			context.globalCompositeOperation = 'lighter'
			drawCross(context, time)
			context.globalCompositeOperation = 'source-over'
			water.draw({
				context,
				horizon,
				roughness: 0.9,
				time,
				tint: [0.05, 0.05, 0.1, 0.22],
			})
			context.drawImage(sand.canvas, 0, sand.top, width, height - sand.top)
			surf.draw({ context, time })
			context.drawImage(dune.canvas, 0, 0, width, height)
			context.drawImage(tree.canvas, 0, 0, width, height)

			const brightness = smoothstep((age - LIGHTS_ON_SECONDS) / 2.6)
			const top = { x: treeX, y: treeY - treeHeight }
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, warmGlow, {
				alpha: 0.2 * brightness,
				radius: treeHeight * 0.62,
				x: treeX,
				y: treeY - treeHeight * 0.42,
			})
			drawBulbs(context, { age, time })
			drawMoths(context, { brightness, time })
			drawGlow(context, warmGlow, {
				...top,
				alpha: 0.55 * brightness,
				radius: 40 * unit,
			})
			drawGlow(context, flameGlow, {
				...top,
				alpha: brightness,
				radius: 9 * unit,
			})
		},
	}
}

function createLayout(stage: SceneStage): BeachLayout {
	const { height, isCompact, unit, width } = stage
	const beachUnit = unit * (isCompact ? COMPACT_BEACH_SCALE : 1)
	const shoreEnds = isCompact
		? ([0.968, 0.932] as const)
		: ([0.862, 0.788] as const)
	// The surf shader repeats this line.
	const getShoreY = (x: number) => {
		const across = x / width
		return (
			height * lerp(shoreEnds[0], shoreEnds[1], smoothstep(across)) +
			(Math.sin(across * 6.3 + 1.2) * 4 + Math.sin(across * 15 + 4) * 2) *
				beachUnit
		)
	}
	const getDuneRise = (x: number) => smoothstep((x / width - 0.7) / 0.24)
	const duneHeight = isCompact ? 24 : 27
	return {
		beachUnit,
		getDuneRise,
		getDuneY: (x) =>
			getShoreY(x) -
			getDuneRise(x) * (duneHeight + getHillNoise(x, 2.1, 5) * 5) * beachUnit +
			3 * beachUnit,
		getShoreY,
		horizon: height * (isCompact ? 0.912 : 0.712),
		shoreEnds,
		treeHeight: isCompact ? 124 : 326 * unit,
		treeX: width * (isCompact ? 0.82 : 0.888),
		treeY: height * (isCompact ? 0.955 : 0.846),
	}
}

function createMoths(): Moth[] {
	const random = createRandom(8)
	return Array.from({ length: MOTH_COUNT }, () => {
		const wanderPhase = random() * TAU
		const flutterPhase = random() * TAU
		const speed = 0.3 + random() * 0.7
		const range = 0.25 + random() * 0.65
		return { flutterPhase, range, speed, wanderPhase }
	})
}

/** Like `bakeLayer`, for painting that pauses along the way. */
function createStageLayer({ height, pixelRatio, width }: SceneStage): Layer {
	const layer = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	layer.context.scale(pixelRatio, pixelRatio)
	return layer
}

/** A blade of grass, bending further the more it leans. */
function drawBlade({
	context,
	lean,
	length,
	rootY,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	lean: number
	length: number
	rootY: number
	x: number
	y: number
}) {
	context.beginPath()
	context.moveTo(x, rootY)
	context.quadraticCurveTo(
		x + lean * length * 0.3,
		y - length * 0.8,
		x + lean * length * 0.95,
		y - length * (0.95 - Math.abs(lean) * 0.35),
	)
	context.stroke()
}

function* paintDistantPines({
	context,
	layout,
	random,
	stage,
}: PaintParams & { random: () => number }): Generator<
	undefined,
	void,
	undefined
> {
	const { isCompact, unit, width } = stage
	const { beachUnit, getDuneY, treeHeight, treeX } = layout
	const count = isCompact ? 6 : 9
	for (let index = 0; index < count; index += 1) {
		const nearness = (index + 0.4 + random() * 0.4) / count
		const x = width * lerp(0.785, 1, nearness)
		const isBehindTree = Math.abs(x - treeX) < treeHeight * 0.07
		if (isBehindTree) continue
		const blend = (far: string, near: string) =>
			toHex(mixColors(toRgb(far), toRgb(near), nearness))
		yield* growChristmasPine({
			context,
			dark: blend('#33273a', '#12131a'),
			height:
				lerp(40, 138, nearness ** 1.2) *
				(0.8 + random() * 0.35) *
				unit *
				(isCompact ? COMPACT_BEACH_SCALE : 1),
			mid: blend('#3d2f41', '#1d2028'),
			random,
			tip: blend('#6d4c54', '#4a3840'),
			x,
			y: getDuneY(x) + 5 * beachUnit,
		})
	}
}

/** What stands behind the beach: a row of pines, a low dune, and its grass. */
function* paintDune({
	context,
	layout,
	stage,
}: PaintParams): Generator<undefined, void, undefined> {
	const random = createRandom(61)
	yield* paintDistantPines({ context, layout, random, stage })
	paintDuneSand({ context, layout, stage })
	yield
	yield* paintDuneGrass({ context, layout, random, stage })

	// The light the tree throws round itself.
	paintPool({
		context,
		operation: 'lighter',
		radiusX: layout.treeHeight * 0.86,
		radiusY: 58 * layout.beachUnit,
		stops: [
			[0, 'rgba(255,186,104,.5)'],
			[0.35, 'rgba(240,156,88,.24)'],
			[1, 'rgba(220,130,80,0)'],
		],
		x: layout.treeX,
		y: layout.treeY,
	})
}

function* paintDuneGrass({
	context,
	layout,
	random,
	stage,
}: PaintParams & { random: () => number }): Generator<
	undefined,
	void,
	undefined
> {
	const { isCompact, unit, width } = stage
	const { beachUnit, getDuneRise, getDuneY } = layout
	const tuftCount = isCompact ? 26 : 84
	const tuftUnit = unit * (isCompact ? COMPACT_BEACH_SCALE ** 0.6 : 1)
	context.lineWidth = 0.75
	for (let tuft = 0; tuft < tuftCount; tuft += 1) {
		const across = 0.8 + random() ** 0.9 * 0.21
		const x = across * width
		const y =
			getDuneY(x) + (1 + random() ** 2 * 13 * getDuneRise(x)) * beachUnit
		const size =
			(5 + smoothstep((across - 0.78) / 0.14) * 11) *
			(0.7 + random() * 0.6) *
			tuftUnit
		for (let blade = 0; blade < BLADES_PER_DUNE_TUFT; blade += 1) {
			const lean = (random() + random() - 1) * 0.95 + 0.14
			const length = size * (0.55 + random() * 0.6)
			const bladeX = x + (random() - 0.5) * size * 0.5
			context.strokeStyle = toCss(
				mixColors(DUNE_GRASS_DARK, DUNE_GRASS_LIT, random() ** 2 * 0.7),
				0.9,
			)
			drawBlade({ context, lean, length, rootY: y + 1, x: bladeX, y })
		}
		if (tuft % 8 === 7) yield
	}
}

function paintDuneSand({ context, layout, stage }: PaintParams) {
	const { height, isCompact, width } = stage
	const sand = bakeLayer({
		paint: (sandContext) => {
			fillRidge({
				context: sandContext,
				fill: createVerticalGradient({
					bottom: height * (isCompact ? 0.955 : 0.845),
					context: sandContext,
					stops: [
						[0, '#5a464a'],
						[0.45, 'rgba(112,84,78,.85)'],
						[1, 'rgba(136,102,90,0)'],
					],
					top: height * (isCompact ? 0.922 : 0.75),
				}),
				getY: layout.getDuneY,
				stage,
				step: 2,
			})
			// The dune fades out towards the open beach.
			const fade = sandContext.createLinearGradient(
				width * 0.69,
				0,
				width * 0.84,
				0,
			)
			fade.addColorStop(0, 'rgba(0,0,0,0)')
			fade.addColorStop(1, '#000')
			sandContext.globalCompositeOperation = 'destination-in'
			sandContext.fillStyle = fade
			sandContext.fillRect(0, 0, width, height)
		},
		stage,
	})
	context.drawImage(sand, 0, 0, width, height)
}

/** A soft ellipse of light or shadow on the ground. */
function paintPool({
	context,
	operation,
	radiusX,
	radiusY,
	stops,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	operation: GlobalCompositeOperation
	radiusX: number
	radiusY: number
	stops: readonly ColorStop[]
	x: number
	y: number
}) {
	const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1)
	for (const [offset, color] of stops) gradient.addColorStop(offset, color)
	context.save()
	context.globalCompositeOperation = operation
	context.translate(x, y)
	context.scale(radiusX, radiusY)
	context.fillStyle = gradient
	context.fillRect(-1, -1, 2, 2)
	context.restore()
}

/** Paints the Christmas tree, and returns the bulbs to light on it. */
function* paintTree({
	context,
	layout,
	stage,
}: PaintParams): Generator<undefined, PineBulb[], undefined> {
	const { beachUnit, treeHeight, treeX, treeY } = layout
	const bulbs = yield* growChristmasPine({
		bark: '#4a3524',
		context,
		dark: '#0a1212',
		hasBulbs: true,
		height: treeHeight,
		lamplight: 1,
		mid: '#1b2b25',
		random: createRandom(9),
		spread: stage.isCompact ? 0.22 : 0.235,
		tip: '#5b5540',
		x: treeX,
		y: treeY,
	})
	paintTreeFoot({ context, layout, stage })
	// It sits in its own soft shadow.
	paintPool({
		context,
		operation: 'destination-over',
		radiusX: treeHeight * 0.1,
		radiusY: 7 * beachUnit,
		stops: [
			[0, 'rgba(46,28,24,.62)'],
			[0.4, 'rgba(46,28,24,.26)'],
			[1, 'rgba(46,28,24,0)'],
		],
		x: treeX,
		y: treeY + 4 * beachUnit,
	})
	paintTreeGrass({ context, layout })

	const random = createRandom(3)
	return bulbs.filter(() => random() > 0.16)
}

/** The bare trunk below the branches, flaring where it meets the sand. */
function paintTreeFoot({ context, layout, stage }: PaintParams) {
	const { beachUnit, treeHeight, treeX, treeY } = layout
	const top = treeY - treeHeight * 0.135
	const bottom = treeY + 4 * beachUnit
	const waist = treeY - 3 * (stage.isCompact ? COMPACT_BEACH_SCALE : 1)
	context.fillStyle = createVerticalGradient({
		bottom: treeY + 5 * stage.unit,
		context,
		stops: [
			[0, '#4a3622'],
			[0.6, '#5a4028'],
			[1, '#4a372a'],
		],
		top,
	})
	context.beginPath()
	context.moveTo(treeX - treeHeight * 0.0108, top)
	context.quadraticCurveTo(
		treeX - treeHeight * 0.0115,
		waist,
		treeX - treeHeight * 0.02,
		bottom,
	)
	context.lineTo(treeX + treeHeight * 0.02, bottom)
	context.quadraticCurveTo(
		treeX + treeHeight * 0.0115,
		waist,
		treeX + treeHeight * 0.0108,
		top,
	)
	context.fill()
}

function paintTreeGrass({
	context,
	layout,
}: Pick<PaintParams, 'context' | 'layout'>) {
	const { beachUnit, treeHeight, treeX, treeY } = layout
	const random = createRandom(12)
	context.lineWidth = 0.8
	for (const tuft of TREE_TUFTS) {
		const y = treeY + tuft.y * beachUnit
		for (let blade = 0; blade < BLADES_PER_TREE_TUFT; blade += 1) {
			const x =
				treeX +
				tuft.x * treeHeight +
				(random() - 0.5) * tuft.size * 0.35 * beachUnit
			const lean = (random() + random() - 1) * 1.05 + 0.1
			const length = tuft.size * (0.55 + random() * 0.6) * beachUnit
			context.strokeStyle = toCss(
				mixColors(TREE_GRASS_DARK, TREE_GRASS_LIT, random() ** 1.3 * 0.85),
				0.92,
			)
			drawBlade({ context, lean, length, rootY: y, x, y })
		}
	}
}

function placeSouthernCross({
	height,
	isCompact,
	unit,
	width,
}: SceneStage): SkyStar[] {
	const scale = (isCompact ? 0.55 : 1) * unit
	const centerX = width * (isCompact ? 0.2 : 0.165) + 60 * scale
	const centerY = height * (isCompact ? 0.07 : 0.17)
	const cosine = Math.cos(CROSS_TILT)
	const sine = Math.sin(CROSS_TILT)
	return SOUTHERN_CROSS.map(({ color, size, x, y }) => ({
		color,
		size,
		x: centerX + (x * cosine - y * sine) * scale,
		y: centerY + (x * sine + y * cosine) * scale,
	}))
}
