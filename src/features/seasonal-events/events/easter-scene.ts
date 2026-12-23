import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import { drawBush } from '../scene-kit/bush'
import {
	clamp,
	createGlow,
	createHaze,
	createLayer,
	createRandom,
	createVerticalGradient,
	drawGlow,
	fillCircle,
	fillRidge,
	getHillNoise,
	lerp,
	mixColors,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'
import { bakeEasterEgg, EGG_FRAME } from './easter-eggs'

type DewDrop = {
	phase: number
	radius: number
	sunlight: number
	x: number
	y: number
}

type Egg = {
	angle: number
	image: HTMLCanvasElement
	radius: number
	/** The row of grass that the egg lies behind. */
	row: number
	x: number
	y: number
}

type GrassRow = {
	canvas: HTMLCanvasElement
	dewDrops: DewDrop[]
	eggs: Egg[]
	ground: number
}

type Hedgerow = {
	/** Trees for every unit of width. */
	density: number
	/** Fraction of the stage height. */
	ground: number
	size: number
	tones: { dark: string; lit: string; mid: string }
}

type Painting<Result> = Generator<undefined, Result, undefined>

/** Seeds of the arrangements that hide the eggs well. */
export const EASTER_HIDING_PLACES = [4, 19, 52] as const

const SUN_X = 0.24

const GRASS_ROW_COUNT = 4
/** Blades for every unit of width, from the back row to the front. */
const BLADE_DENSITIES = [1.35, 0.95, 0.6, 0.34]
const BLADES_PER_SLICE = 60

const GRASS_FAR = toRgb('#22382e')
const GRASS_NEAR = toRgb('#0e1a18')
const GRASS_SUNLIT = toRgb('#b59a62')
const GRASS_TIP = toRgb('#ffdca0')
const GRASS_RIB = toRgb('#ffe2ae')
const DAISY_SHADED = toRgb('#8e93a8')
const DAISY_SUNLIT = toRgb('#fff0dc')

const EGG_POSITIONS = [0.13, 0.35, 0.58, 0.74, 0.9]
const COMPACT_EGG_POSITIONS = [0.2, 0.55, 0.84]
/** Neighboring eggs alternate between two rows of grass. */
const EGG_ROWS = [1, 2, 1, 2, 1]

/** Easter: early, before anyone else is up. */
export function* createEasterScene({
	hidingPlace,
	stage,
}: {
	hidingPlace: (typeof EASTER_HIDING_PLACES)[number]
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, unit, width } = stage
	const horizon = isCompact ? 0.93 : 0.8
	const dewGlow = createGlow('#fff2d6', 1.8)
	yield
	const haze = createHaze()
	yield
	const backdrop = yield* paintBackdrop({ horizon, stage })
	const eggs = yield* hideEggs({ hidingPlace, horizon, stage })
	const rows: GrassRow[] = []
	for (let row = 0; row < GRASS_ROW_COUNT; row += 1) {
		rows.push(yield* growGrassRow({ eggs, horizon, row, stage }))
	}

	return {
		draw: ({ context, time }) => {
			context.drawImage(backdrop, 0, 0, width, height)
			context.globalAlpha = 0.16
			for (let index = 0; index < 3; index += 1) {
				context.drawImage(
					haze,
					width * (((index * 0.4 + time * 0.004) % 1.5) - 0.45),
					height * (isCompact ? 0.88 : 0.72),
					width * 0.6,
					90 * unit,
				)
			}
			context.globalAlpha = 1

			for (const [index, row] of rows.entries()) {
				for (const egg of row.eggs) drawEgg(context, egg)

				const sway =
					(Math.sin(time * 0.8 + index * 0.7) +
						0.4 * Math.sin(time * 1.9 + index)) *
					0.012 *
					(1 + index * 0.4)
				context.save()
				// Lean the whole row from its roots.
				context.transform(1, 0, -sway, 1, sway * row.ground, 0)
				context.drawImage(row.canvas, 0, 0, width, height)
				context.globalCompositeOperation = 'lighter'
				for (const drop of row.dewDrops) {
					const sparkle = clamp(
						0.35 +
							drop.sunlight * 0.5 +
							0.5 * Math.sin(time * 1.1 + drop.phase) ** 9,
					)
					drawGlow(context, dewGlow, {
						alpha: sparkle * 0.75,
						radius: drop.radius * 3.4,
						x: drop.x,
						y: drop.y,
					})
				}
				context.restore()
			}
		},
	}
}

function createStageLayer(stage: SceneStage) {
	const layer = createLayer({
		height: stage.height * stage.pixelRatio,
		width: stage.width * stage.pixelRatio,
	})
	layer.context.scale(stage.pixelRatio, stage.pixelRatio)
	return layer
}

function drawEgg(
	context: CanvasRenderingContext2D,
	{ angle, image, radius, x, y }: Egg,
) {
	context.save()
	context.translate(x, y)
	context.rotate(angle)
	context.drawImage(
		image,
		-radius * EGG_FRAME.centerX,
		-radius * EGG_FRAME.centerY,
		radius * EGG_FRAME.width,
		radius * EGG_FRAME.height,
	)
	context.restore()
}

function getRowGround({
	horizon,
	row,
	stage,
}: {
	horizon: number
	row: number
	stage: SceneStage
}): number {
	return stage.height * lerp(horizon + 0.035, 1.03, row / 3)
}

function* growGrassRow({
	eggs,
	horizon,
	row,
	stage,
}: {
	eggs: readonly Egg[]
	horizon: number
	row: number
	stage: SceneStage
}): Painting<GrassRow> {
	const { height, unit, width } = stage
	const { canvas, context } = createStageLayer(stage)
	const random = createRandom(100 + row)
	const ground = getRowGround({ horizon, row, stage })
	const eggsBehind = eggs.filter((egg) => egg.row < row)
	const dewDrops: DewDrop[] = []

	context.fillStyle = createVerticalGradient({
		bottom: ground + 34 * unit,
		context,
		stops: [
			[0, 'rgba(11,20,18,0)'],
			[1, '#0b1412'],
		],
		top: ground - 4 * unit,
	})
	context.fillRect(0, ground - 4 * unit, width, height)

	const bladeCount = Math.round((width / unit) * BLADE_DENSITIES[row])
	for (let index = 0; index < bladeCount; index += 1) {
		if (index % BLADES_PER_SLICE === 0) yield
		const x = random() * (width + 60) - 30
		let bladeHeight = (30 + random() * 34 + row * 17) * unit
		const lean =
			((random() - 0.42) * 46 + (random() > 0.86 ? (random() - 0.5) * 70 : 0)) *
			unit
		// Leave most of each egg showing.
		const hiddenEgg = eggsBehind.find(
			(egg) => Math.abs(x + lean * 0.4 - egg.x) < egg.radius * 1.25,
		)
		if (hiddenEgg) {
			const tallest =
				ground -
				hiddenEgg.y -
				hiddenEgg.radius * (0.1 + random() * 0.5) +
				(random() > 0.93 ? 40 * unit : 0)
			bladeHeight = Math.min(bladeHeight, Math.max(10 * unit, tallest))
		}
		const halfWidth = (0.6 + row * 0.62 + random() * 0.75) * unit
		const sunlight = Math.exp(-(((x - width * SUN_X) / (width * 0.34)) ** 2))
		const color = mixColors(
			mixColors(GRASS_FAR, GRASS_NEAR, row / 4),
			GRASS_SUNLIT,
			clamp(sunlight * (0.5 - row * 0.08) * (0.15 + random() * 0.95)),
		)
		const tipX = x + lean
		const tipY = ground - bladeHeight

		context.fillStyle = createVerticalGradient({
			bottom: ground + 30,
			context,
			stops: [
				[0, toCss(mixColors(color, GRASS_TIP, sunlight * 0.36))],
				[0.5, toCss(color)],
				[1, '#0a1211'],
			],
			top: tipY,
		})
		context.beginPath()
		context.moveTo(x - halfWidth, ground + 44 * unit)
		context.quadraticCurveTo(
			x - halfWidth * 0.4,
			ground - bladeHeight * 0.55,
			tipX,
			tipY,
		)
		context.quadraticCurveTo(
			x + halfWidth * 1.2,
			ground - bladeHeight * 0.5,
			x + halfWidth,
			ground + 44 * unit,
		)
		context.fill()

		if (random() > 0.55) {
			// A midrib catches the light on some blades.
			context.strokeStyle = toCss(
				mixColors(color, GRASS_RIB, 0.1 + sunlight * 0.3),
				0.5,
			)
			context.lineWidth = 0.6
			context.beginPath()
			context.moveTo(x, ground + 6)
			context.quadraticCurveTo(
				x + halfWidth * 0.3,
				ground - bladeHeight * 0.52,
				tipX,
				tipY,
			)
			context.stroke()
		}
		if (row < 3 && random() > 0.985) {
			paintDaisy({
				context,
				random,
				size: (1.5 + row * 0.7) * unit,
				sunlight,
				x: tipX,
				y: tipY,
			})
		}
		if (row > 0 && random() > 0.978) {
			const along = 0.55 + random() * 0.4
			const radius = (0.9 + random() * 1.5) * unit * (0.7 + row * 0.18)
			dewDrops.push({
				phase: random() * TAU,
				radius,
				sunlight,
				x: lerp(x, tipX, along * along),
				y: lerp(ground, tipY, along),
			})
		}
	}

	return {
		canvas,
		dewDrops,
		eggs: eggs.filter((egg) => egg.row === row),
		ground,
	}
}

function* hideEggs({
	hidingPlace,
	horizon,
	stage,
}: {
	hidingPlace: number
	horizon: number
	stage: SceneStage
}): Painting<Egg[]> {
	const { isCompact, unit, width } = stage
	const random = createRandom(hidingPlace)
	const eggs: Egg[] = []
	const positions = isCompact ? COMPACT_EGG_POSITIONS : EGG_POSITIONS
	for (const [index, position] of positions.entries()) {
		// The order of these random numbers decides the arrangement.
		const row = EGG_ROWS[(index + Math.floor(random() * 2)) % EGG_ROWS.length]
		const radius = (row === 2 ? 36 : 26) * unit
		const x = (position + (random() - 0.5) * 0.11) * width
		const y =
			getRowGround({ horizon, row, stage }) - radius * (0.75 + random() * 0.5)
		const angle = (random() - 0.5) * 1.5
		const paletteIndex = index + Math.floor(random() * 5)
		const image = bakeEasterEgg({ paletteIndex, radius, random, stage })
		eggs.push({ angle, image, radius, row, x, y })
		yield
	}
	return eggs
}

function* paintBackdrop({
	horizon,
	stage,
}: {
	horizon: number
	stage: SceneStage
}): Painting<HTMLCanvasElement> {
	const { height, unit, width } = stage
	const { canvas, context } = createStageLayer(stage)
	const random = createRandom(8)

	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: [
			[0, '#131a2a'],
			[0.4, '#25304a'],
			[0.62, '#5a5570'],
			[0.77, '#b98476'],
			[0.84, '#6a6456'],
			[1, '#141c1a'],
		],
		top: 0,
	})
	context.fillRect(0, 0, width, height)

	const sunGlow = createGlow('#ffc48a', 0.7)
	const sun = { x: width * SUN_X, y: height * 0.77 }
	context.globalCompositeOperation = 'lighter'
	drawGlow(context, sunGlow, { ...sun, alpha: 0.42, radius: height * 0.6 })
	drawGlow(context, sunGlow, { ...sun, alpha: 0.16, radius: 70 * unit })
	context.globalCompositeOperation = 'source-over'
	context.globalAlpha = 1
	yield

	// Two hedgerows and a line of trees, each paler than the one in front.
	yield* paintHedgerow({
		context,
		hedgerow: {
			density: 0.07,
			ground: horizon - 0.034,
			size: 0.8,
			tones: { dark: '#7d6670', lit: '#c0948a', mid: '#8a7074' },
		},
		random,
		stage,
	})
	context.fillStyle = createVerticalGradient({
		bottom: height * (horizon - 0.02),
		context,
		stops: [
			[0, 'rgba(214,158,134,0)'],
			[1, 'rgba(214,158,134,.3)'],
		],
		top: height * (horizon - 0.1),
	})
	context.fillRect(0, height * (horizon - 0.1), width, height * 0.08)
	yield* paintHedgerow({
		context,
		hedgerow: {
			density: 0.05,
			ground: horizon - 0.012,
			size: 1.25,
			tones: { dark: '#4a4c56', lit: '#b08870', mid: '#5a5a60' },
		},
		random,
		stage,
	})
	context.fillStyle = createVerticalGradient({
		bottom: height * (horizon + 0.01),
		context,
		stops: [
			[0, 'rgba(190,150,130,0)'],
			[1, 'rgba(190,150,130,.26)'],
		],
		top: height * (horizon - 0.06),
	})
	context.fillRect(0, height * (horizon - 0.06), width, height * 0.07)

	paintField({ context, horizon, random, stage })
	yield
	return canvas
}

function paintDaisy({
	context,
	random,
	size,
	sunlight,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	random: () => number
	size: number
	sunlight: number
	x: number
	y: number
}) {
	// Still closed up against the cold.
	for (let petal = 0; petal < 11; petal += 1) {
		const angle = (petal / 11) * TAU
		context.fillStyle = toCss(
			mixColors(
				DAISY_SHADED,
				DAISY_SUNLIT,
				clamp(sunlight * 0.7 + random() * 0.4),
			),
		)
		context.beginPath()
		context.ellipse(
			x + Math.cos(angle) * size * 0.9,
			y + Math.sin(angle) * size * 0.5,
			size * 0.62,
			size * 0.26,
			angle,
			0,
			TAU,
		)
		context.fill()
	}
	context.fillStyle = '#c99a4a'
	fillCircle(context, x, y, size * 0.42)
}

function paintField({
	context,
	horizon,
	random,
	stage,
}: {
	context: CanvasRenderingContext2D
	horizon: number
	random: () => number
	stage: SceneStage
}) {
	const { height, unit, width } = stage
	context.fillStyle = createVerticalGradient({
		bottom: height,
		context,
		stops: [
			[0, 'rgba(52,64,58,0)'],
			[0.25, 'rgba(38,52,46,.9)'],
			[1, '#0d1413'],
		],
		top: height * (horizon - 0.03),
	})
	context.fillRect(0, height * (horizon - 0.03), width, height)

	// Dew far across the field, out of focus.
	for (let index = 0; index < 90; index += 1) {
		const radius = (3 + random() * 11) * unit
		context.globalAlpha = 0.05 + random() * 0.12
		context.fillStyle = random() > 0.5 ? '#ffe0b0' : '#c9e0c0'
		fillCircle(
			context,
			random() * width,
			height * (horizon - 0.01 + random() * 0.1),
			radius,
		)
	}
	context.globalAlpha = 1
}

function* paintHedgerow({
	context,
	hedgerow: { density, ground, size, tones },
	random,
	stage,
}: {
	context: CanvasRenderingContext2D
	hedgerow: Hedgerow
	random: () => number
	stage: SceneStage
}): Painting<void> {
	const { height, unit, width } = stage
	const getGround = (x: number) =>
		height * ground - getHillNoise(x, 0.8, size * 7) * 9 * unit
	fillRidge({ context, fill: tones.dark, getY: getGround, stage })

	const bushCount = Math.round((width / unit) * density)
	for (let index = 0; index < bushCount; index += 1) {
		const x = ((index + random()) / bushCount) * width * 1.04 - width * 0.02
		// Gaps and taller stretches, so the hedge never looks clipped.
		const fullness = 0.45 + 0.55 * clamp(getHillNoise(x, 1.7, size * 5) + 0.4)
		const bushHeight = (13 + random() * 30) * size * fullness * unit
		const bushWidth = bushHeight * (1.05 + random() * 0.6)
		drawBush({
			...tones,
			context,
			density: 2.6,
			hasTrunk: bushHeight > 26 * unit,
			height: bushHeight,
			leafSize: (0.8 + size * 0.2) * unit ** 0.5,
			light: [x < width * SUN_X ? 0.7 : -0.8, -0.35],
			random,
			width: bushWidth,
			x,
			y: getGround(x) + 3,
		})
		yield
	}
}
