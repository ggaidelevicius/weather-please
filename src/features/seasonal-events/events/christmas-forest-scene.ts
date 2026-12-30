import type { SceneMoment, SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	clamp,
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
	lerp,
	mixColors,
	smoothstep,
	TAU,
	toHex,
	toRgb,
} from '../scene-kit/drawing'
import { type FirBulb, type FirColors, growFir } from './christmas-fir'

type Layout = {
	/** Where the forest meets the snow. */
	forestY: number
	tree: Tree
}

type Snowflake = {
	/** From 0 far away to 1 up close. */
	depth: number
	phase: number
	x: number
	y: number
}

type Tree = { height: number; spread: number; x: number; y: number }

type TreeRow = {
	colors: Omit<FirColors, 'snowHigh' | 'snowLow'>
	/** Trees across a stage of the reference width. */
	count: number
	height: number
	/** How far below the edge of the forest the row stands. */
	offsetY: number
	snow: number
}

// Back to front.
const FOREST_ROWS: readonly TreeRow[] = [
	{
		colors: { dark: '#22344a', mid: '#283c54', tip: '#344963' },
		count: 64,
		height: 78,
		offsetY: -16,
		snow: 0.3,
	},
	{
		colors: { dark: '#16253a', mid: '#1d3048', tip: '#31475f' },
		count: 40,
		height: 118,
		offsetY: -5,
		snow: 0.42,
	},
	{
		colors: { dark: '#0c1626', mid: '#142438', tip: '#2a3f56' },
		count: 22,
		height: 165,
		offsetY: 5,
		snow: 0.5,
	},
]

const LIT_TREE_COLORS: FirColors = {
	dark: '#0a1a1a',
	mid: '#112a26',
	snowHigh: '#a9b6c4',
	snowLow: '#3f5570',
	tip: '#2c4a3c',
}

const LIGHTS_ON_SECONDS = 0.6

/** Christmas in the north: one lit fir at the edge of a snowy forest. */
export function* createChristmasForestScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, unit, width } = stage
	const layout = createLayout(stage)
	const { tree } = layout
	const star = { x: tree.x, y: tree.y - tree.height * 0.985 }
	const stars = createStars({ count: 150, depth: 0.5, seed: 19 })
	const snowflakes = createSnowflakes(stage)
	const softGlow = createGlow('#ffffff', 0.9)
	const warmGlow = createGlow('#ffb765', 0.9)
	const flameGlow = createGlow('#ffd9a0', 1.6)
	yield

	const { bulbs, canvas: forest } = yield* paintForest({
		layout,
		softGlow,
		stage,
	})

	const drawTreeLights = (
		context: CanvasRenderingContext2D,
		{ age, time }: SceneMoment,
	) => {
		const brightness = smoothstep((age - LIGHTS_ON_SECONDS) / 2.6)
		context.globalCompositeOperation = 'lighter'
		// Light on the snow around the tree.
		context.globalAlpha = 0.5 * brightness
		context.drawImage(
			warmGlow,
			tree.x - tree.height * 0.95,
			tree.y - 34 * unit,
			tree.height * 1.9,
			78 * unit,
		)
		context.globalAlpha = 0.34 * brightness
		context.drawImage(
			warmGlow,
			tree.x - tree.height * 0.45,
			tree.y - 14 * unit,
			tree.height * 0.9,
			34 * unit,
		)
		drawGlow(context, warmGlow, {
			alpha: 0.22 * brightness,
			radius: tree.height * 0.62,
			x: tree.x,
			y: tree.y - tree.height * 0.42,
		})

		for (const { nearness, order, phase, x, y } of bulbs) {
			const alpha =
				smoothstep((age - LIGHTS_ON_SECONDS - order * 2.4) / 0.6) *
				(0.82 + 0.18 * Math.sin(time * 0.8 + phase)) *
				(0.45 + nearness * 0.55)
			if (alpha <= 0) continue
			drawGlow(context, warmGlow, {
				alpha: 0.5 * alpha,
				radius: 13 * unit,
				x,
				y,
			})
			context.globalAlpha = alpha
			context.fillStyle = '#fff0cd'
			fillCircle(context, x, y, 1.25 * unit)
		}

		drawGlow(context, warmGlow, {
			...star,
			alpha: 0.55 * brightness,
			radius: 40 * unit,
		})
		drawGlow(context, flameGlow, {
			...star,
			alpha: brightness,
			radius: 9 * unit,
		})
		context.globalCompositeOperation = 'source-over'
	}

	const drawSnowfall = (context: CanvasRenderingContext2D, time: number) => {
		for (const { depth, phase, x, y } of snowflakes) {
			const fallen = (y + time * 0.0085 * (0.5 + depth)) % 1
			const drifted = (x + Math.sin(time * 0.16 + phase) * 0.014) % 1
			drawGlow(context, softGlow, {
				alpha: 0.35 + depth * 0.35,
				radius: (1.3 + depth * 3.4) * unit ** 0.5,
				x: ((drifted + 1) % 1) * width,
				y: fallen * (height + 16) - 8,
			})
		}
		context.globalAlpha = 1
	}

	return {
		draw: ({ age, context, time }) => {
			context.drawImage(forest, 0, 0, width, height)
			drawStars({ alpha: 0.6, context, stage, stars, time })
			drawTreeLights(context, { age, time })
			drawSnowfall(context, time)
		},
	}
}

function createLayout({ height, isCompact, unit, width }: SceneStage): Layout {
	return isCompact
		? {
				forestY: height * 0.95,
				tree: { height: 130, spread: 0.24, x: width * 0.8, y: height * 0.985 },
			}
		: {
				forestY: height * 0.835,
				tree: {
					height: 336 * unit,
					spread: 0.29,
					x: width * 0.893,
					y: height * 0.925,
				},
			}
}

function createSnowflakes({ isCompact }: SceneStage): Snowflake[] {
	const random = createRandom(8)
	return Array.from({ length: isCompact ? 90 : 170 }, () => {
		const x = random()
		const y = random()
		const depth = 0.25 + random() ** 2.6
		const phase = random() * TAU
		return { depth, phase, x, y }
	})
}

function* paintForest({
	layout: { forestY, tree },
	softGlow,
	stage,
}: {
	layout: Layout
	softGlow: HTMLCanvasElement
	stage: SceneStage
}): Generator<
	undefined,
	{ bulbs: FirBulb[]; canvas: HTMLCanvasElement },
	undefined
> {
	const { height, pixelRatio, width } = stage
	const random = createRandom(61)
	const { canvas, context } = createLayer({
		height: height * pixelRatio,
		width: width * pixelRatio,
	})
	context.scale(pixelRatio, pixelRatio)

	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: [
			[0, '#070b15'],
			[0.45, '#101b2e'],
			[0.75, '#24374f'],
			[0.9, '#3c536e'],
		],
		top: 0,
	})
	context.fillRect(0, 0, width, height)

	for (const row of FOREST_ROWS) {
		yield* paintTreeRow({ context, forestY, random, row, stage })
	}
	paintSnowyGround({ context, forestY, random, softGlow, stage })
	yield

	const bulbs = yield* growFir({
		...tree,
		colors: LIT_TREE_COLORS,
		context,
		hasBulbs: true,
		hasInnerLight: true,
		random: createRandom(14),
		snow: 0.3,
		snowLumpSize: 0.55,
	})
	return { bulbs, canvas }
}

function paintSnowyGround({
	context,
	forestY,
	random,
	softGlow,
	stage,
}: {
	context: CanvasRenderingContext2D
	forestY: number
	random: () => number
	softGlow: HTMLCanvasElement
	stage: SceneStage
}) {
	const { height, unit, width } = stage
	fillRidge({
		context,
		fill: createVerticalGradient({
			bottom: height,
			context,
			stops: [
				[0, '#5d7596'],
				[0.3, '#435a7c'],
				[1, '#141f33'],
			],
			top: forestY - 6 * unit,
		}),
		getY: (x) => forestY + 8 * unit - getHillNoise(x, 0.7, 8) * 7 * unit,
		stage,
	})

	// Soft drifts, so the snow has some shape to it.
	const shadow = createGlow('#0a1222', 0.7)
	for (let index = 0; index < 26; index += 1) {
		const x = random() * width
		const nearness = random()
		const y = lerp(forestY + 18 * unit, height, nearness)
		const radius = (90 + random() * 200) * unit
		context.globalAlpha = 0.1 + random() * 0.12
		context.drawImage(
			random() > 0.45 ? softGlow : shadow,
			x - radius,
			y - 9 * unit,
			radius * 2,
			(14 + nearness * 16) * unit,
		)
	}
	context.globalAlpha = 1

	// Glints of frost.
	for (let index = 0; index < 500; index += 1) {
		context.fillStyle = `rgba(226,238,255,${random() * 0.4})`
		const x = random() * width
		const y = lerp(forestY + 12 * unit, height, random())
		context.fillRect(x, y, 1, 1)
	}
}

function* paintTreeRow({
	context,
	forestY,
	random,
	row,
	stage: { isCompact, unit, width },
}: {
	context: CanvasRenderingContext2D
	forestY: number
	random: () => number
	row: TreeRow
	stage: SceneStage
}): Generator<undefined, void, undefined> {
	const count = Math.round(
		row.count * (isCompact ? 0.45 : 1) * (width / (isCompact ? 390 : 1280)),
	)
	const rowHeight = row.height * (isCompact ? 0.55 : 1)
	const rowY = forestY + row.offsetY * unit
	const colors: FirColors = {
		...row.colors,
		// Nearer, taller rows catch more light.
		snowHigh: toHex(
			mixColors(toRgb('#5b7595'), toRgb('#8ba4c4'), clamp(rowHeight / 170)),
		),
		snowLow: '#2f4560',
	}

	const trees = Array.from({ length: count }, (_, index) => {
		const across = (index + random() * 0.9) / count
		// Shorter in the middle, like the edge of a clearing.
		const fromCenter = Math.abs(across - 0.46) * 2
		const y = rowY + random() * 9 * unit
		const height =
			rowHeight *
			(0.6 + random() * 0.5) *
			(0.62 + fromCenter ** 1.6 * 0.95) *
			unit
		return { height, x: across * width, y }
	}).sort((first, second) => first.y - second.y)
	for (const tree of trees) {
		yield* growFir({
			...tree,
			colors,
			context,
			random,
			snow: row.snow,
			spread: 0.2,
		})
	}

	// Cold mist gathers at the foot of each row.
	context.fillStyle = createVerticalGradient({
		bottom: rowY + 12 * unit,
		context,
		stops: [
			[0, 'rgba(92,120,152,0)'],
			[1, 'rgba(92,120,152,.2)'],
		],
		top: rowY - 120 * unit,
	})
	context.fillRect(0, rowY - 120 * unit, width, 132 * unit)
}
