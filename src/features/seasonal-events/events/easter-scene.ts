import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	clamp,
	createGlow,
	createMist,
	createRandom,
	createStageLayer,
	createVerticalGradient,
	drawGlow,
	fillBackdrop,
	getDrift,
	lerp,
	mixColors,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'
import { bakeEasterEgg, EGG_FRAME } from './easter-egg'

type Dewdrop = { phase: number; x: number; y: number }

type GrassRow = {
	color: string
	/** Where it grows from, as a fraction of the stage height. */
	groundY: number
	hasDew: boolean
	height: number
	/** The color of light on the edge of each blade. */
	light: string
}

const BLADES_PER_SLICE = 80
const LIGHT_X = 0.8
const EGG_TILT = 0.24
/** The egg sits behind the nearest grass. */
const EGG_ROW = 2

const GRASS_ROWS: readonly GrassRow[] = [
	{
		color: '#1b2322',
		groundY: 0.96,
		hasDew: false,
		height: 78,
		light: '#4d4a45',
	},
	{ color: '#121a19', groundY: 1, hasDew: true, height: 104, light: '#6d5a4b' },
	{
		color: '#0a0f10',
		groundY: 1.035,
		hasDew: true,
		height: 130,
		light: '#49433c',
	},
]

/** The bottom of a garden before sunrise, with one egg left in the grass. */
export function* createEasterScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, unit, width } = stage
	const random = createRandom(40)
	const sky = bakeSky(stage)
	yield
	const dewdrops: Dewdrop[] = []
	const rows: HTMLCanvasElement[] = []
	for (const [index, row] of GRASS_ROWS.entries()) {
		const grass = yield* growGrass({ index, random, row, stage })
		dewdrops.push(...grass.dewdrops)
		rows.push(grass.canvas)
	}
	const eggRadius = (isCompact ? 25 : 27) * unit
	const eggX = width * (isCompact ? 0.78 : 0.835)
	const eggY = height * (isCompact ? 0.972 : 0.945)
	const egg = bakeEasterEgg({ radius: eggRadius, stage })
	const dew = createGlow('#f2cdb0', 1.6)
	const haze = createMist({ color: '#8a6266', seed: 6 })

	const drawEgg = (context: CanvasRenderingContext2D) => {
		context.save()
		context.translate(eggX, eggY)
		context.rotate(EGG_TILT)
		context.drawImage(
			egg,
			-eggRadius * EGG_FRAME.centerX,
			-eggRadius * EGG_FRAME.centerY,
			eggRadius * EGG_FRAME.width,
			eggRadius * EGG_FRAME.height,
		)
		context.restore()
	}

	return {
		draw: ({ context, time }) => {
			context.drawImage(sky, 0, 0, width, height)
			context.globalAlpha = 0.13
			for (let index = 0; index < 3; index += 1) {
				const drift = getDrift(time * 0.04, index * 2) * 60 - 330
				context.drawImage(
					haze,
					width * (0.2 + index * 0.3) + drift * unit,
					height * 0.8,
					660 * unit,
					130 * unit,
				)
			}
			context.globalAlpha = 1
			for (const [index, row] of rows.entries()) {
				if (index === EGG_ROW) drawEgg(context)
				// Lean the whole row from the ground up. Nearer grass moves further.
				const lean = getDrift(time * 0.36, index * 0.7) * (0.02 + index * 0.008)
				context.save()
				context.translate(0, height)
				context.transform(1, 0, lean, 1, 0, 0)
				context.drawImage(row, 0, -height, width, height)
				context.restore()
			}
			context.globalCompositeOperation = 'lighter'
			for (const { phase, x, y } of dewdrops) {
				drawGlow(context, dew, {
					alpha: 0.62 * clamp(Math.sin(time * 0.33 + phase)) ** 3,
					radius: 2.5 * unit,
					x,
					y,
				})
			}
		},
	}
}

const bakeSky = (stage: SceneStage) =>
	bakeLayer({
		paint: (context) => {
			fillBackdrop({
				context,
				stage,
				stops: [
					[0, '#0d1018'],
					[0.45, '#141722'],
					[0.78, '#221f2e'],
					[1, '#43303a'],
				],
			})
			context.globalCompositeOperation = 'lighter'
			drawGlow(context, createGlow('#b0705a', 0.8), {
				alpha: 0.24,
				radius: stage.width * 0.34,
				x: stage.width * LIGHT_X,
				y: stage.height * 1.03,
			})
		},
		stage,
	})

function* growGrass({
	index: rowIndex,
	random,
	row,
	stage,
}: {
	index: number
	random: () => number
	row: GrassRow
	stage: SceneStage
}): Generator<
	undefined,
	{ canvas: HTMLCanvasElement; dewdrops: Dewdrop[] },
	undefined
> {
	const { height, isCompact, unit, width } = stage
	const { canvas, context } = createStageLayer(stage)
	const dewdrops: Dewdrop[] = []
	const color = toRgb(row.color)
	const lightColor = toRgb(row.light)
	const groundY = height * row.groundY + 6 * unit
	const spacing = unit * (isCompact ? 1.3 : 1)
	let bladeCount = 0
	let x = -30
	while (x < width + 30) {
		bladeCount += 1
		if (bladeCount % BLADES_PER_SLICE === 0) yield
		const clump =
			0.55 +
			0.32 * Math.sin((x * 0.011) / unit + rowIndex * 2) +
			0.2 * Math.sin((x * 0.034) / unit + rowIndex)
		const bladeHeight =
			row.height * unit * clamp(clump, 0.22, 1.1) * (0.5 + random() * 0.62)
		const lean = (random() - 0.46) * bladeHeight * 0.72
		const halfWidth = (1.3 + random() * 1.7 + rowIndex * 0.5) * unit
		const distance = Math.abs(x - width * LIGHT_X) / (width * 0.46)
		const brightness = clamp(1 - distance) * (0.35 + random() * 0.6)
		const tipX = x + lean
		const tipY = groundY - bladeHeight

		context.fillStyle = toCss(mixColors(color, [6, 8, 10], random() * 0.45))
		context.beginPath()
		context.moveTo(x - halfWidth, groundY)
		context.quadraticCurveTo(
			x - halfWidth * 0.6 + lean * 0.12,
			groundY - bladeHeight * 0.6,
			tipX,
			tipY,
		)
		context.quadraticCurveTo(
			x + halfWidth * 0.7 + lean * 0.2,
			groundY - bladeHeight * 0.55,
			x + halfWidth,
			groundY,
		)
		context.fill()

		context.strokeStyle = toCss(lightColor, brightness * 0.7)
		context.lineWidth = 0.7 * unit
		context.beginPath()
		context.moveTo(
			x + halfWidth * 0.5 + lean * 0.08,
			groundY - bladeHeight * 0.3,
		)
		context.quadraticCurveTo(
			x + halfWidth * 0.55 + lean * 0.22,
			groundY - bladeHeight * 0.6,
			tipX,
			tipY,
		)
		context.stroke()

		if (row.hasDew && brightness > 0.45 && random() < 0.13) {
			dewdrops.push({
				phase: random() * TAU,
				x: lerp(x + lean * 0.25, tipX, 0.8),
				y: lerp(groundY - bladeHeight * 0.6, tipY, 0.72),
			})
		}
		x += (2.6 + random() * 4.6) * spacing
	}

	// Close the ground behind the blades, so nothing shows between their roots.
	const top = height * row.groundY - 26 * unit
	context.globalCompositeOperation = 'destination-over'
	context.fillStyle = createVerticalGradient({
		bottom: top + 30 * unit,
		context,
		stops: [
			[0, toCss(color, 0)],
			[1, row.color],
		],
		top,
	})
	context.fillRect(0, top, width, height)
	return { canvas, dewdrops }
}
