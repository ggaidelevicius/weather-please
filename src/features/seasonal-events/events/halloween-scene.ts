import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	createGlow,
	createMist,
	drawGlow,
	fillBackdrop,
	getDrift,
	smoothstep,
	softenCanvas,
	TAU,
} from '../scene-kit/drawing'
import { createWoodsPainter, type TrunkRow } from './halloween-woods'

type FogBank = {
	alpha: number
	height: number
	/** Nearer banks move faster. */
	layer: number
	/** The middle of the bank, as a fraction of the stage height. */
	y: number
}

type Row = Omit<TrunkRow, 'positions'> & {
	compactPositions: readonly number[]
	positions: readonly number[]
}

const FAR_TREES: Row = {
	barkDensity: 0,
	color: '#161d20',
	compactPositions: [0.2, 0.44, 0.7, 0.93],
	light: '#161d20',
	positions: [0.05, 0.17, 0.27, 0.36, 0.48, 0.57, 0.66, 0.74, 0.86, 0.965],
	width: 17,
}
const MIDDLE_TREES: Row = {
	barkDensity: 5,
	color: '#0e1315',
	compactPositions: [0.08, 0.86],
	light: '#2c383b',
	positions: [0.115, 0.3, 0.7, 0.905],
	width: 32,
}
const NEAR_TREES: Row = {
	barkDensity: 8,
	color: '#07090a',
	compactPositions: [-0.02],
	light: '#232c2e',
	positions: [0.012, 0.975],
	width: 92,
}

const FAR_FOG: FogBank = { alpha: 0.22, height: 270, layer: 0, y: 0.76 }
const MIDDLE_FOG: FogBank = { alpha: 0.26, height: 230, layer: 1, y: 0.88 }
const NEAR_FOG: FogBank = { alpha: 0.16, height: 170, layer: 2, y: 1 }
const FOG_PATCHES = 5

/** One pair opens at a time, each somewhere new. Fractions of the stage. */
const EYE_SPOTS = [
	{ x: 0.94, y: 0.66 },
	{ x: 0.06, y: 0.6 },
	{ x: 0.83, y: 0.71 },
	{ x: 0.2, y: 0.74 },
]
const EYES_INTERVAL_SECONDS = 24
const EYES_DELAY_SECONDS = 6
const EYES_OPEN_SECONDS = 9
const EYES_BLINK_AT = 4.6
const EYES_BLINK_SECONDS = 0.22

/** A few trunks in slow fog, with a light a long way off. */
export function* createHalloweenScene({
	stage,
}: {
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, width } = stage
	const paintWoods = createWoodsPainter(stage)
	const paintRow = ({ compactPositions, positions, ...row }: Row) =>
		paintWoods({ ...row, positions: isCompact ? compactPositions : positions })
	const backdrop = bakeLayer({
		paint: (context) =>
			fillBackdrop({
				context,
				stage,
				stops: [
					[0, '#0b0e11'],
					[0.45, '#12171b'],
					[0.8, '#1c2427'],
					[1, '#141a1c'],
				],
			}),
		stage,
	})
	yield
	const farTrees = softenCanvas(paintRow(FAR_TREES), 2)
	yield
	const middleTrees = paintRow(MIDDLE_TREES)
	yield
	const nearTrees = paintRow(NEAR_TREES)
	yield
	const fog = [
		createMist({ color: '#5c6d70', seed: 5 }),
		createMist({ color: '#4b5a5e', seed: 18 }),
	]
	const lanternGlow = createGlow('#b4713a', 0.85)
	const eyeGlow = createGlow('#c99a4e', 1.5)

	return {
		draw: ({ context, time }) => {
			context.drawImage(backdrop, 0, 0, width, height)
			drawLantern({ context, glow: lanternGlow, stage, time })
			context.globalAlpha = 0.9
			context.drawImage(farTrees, 0, 0, width, height)
			drawFog({ bank: FAR_FOG, context, fog, stage, time })
			context.drawImage(middleTrees, 0, 0, width, height)
			drawEyes({ context, glow: eyeGlow, stage, time })
			drawFog({ bank: MIDDLE_FOG, context, fog, stage, time })
			context.drawImage(nearTrees, 0, 0, width, height)
			drawFog({ bank: NEAR_FOG, context, fog, stage, time })
		},
	}
}

function drawEyes({
	context,
	glow,
	stage: { height, unit, width },
	time,
}: {
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	stage: SceneStage
	time: number
}) {
	const turn = Math.floor(time / EYES_INTERVAL_SECONDS)
	const age = time - turn * EYES_INTERVAL_SECONDS - EYES_DELAY_SECONDS
	const isBlinking = Math.abs(age - EYES_BLINK_AT) < EYES_BLINK_SECONDS / 2
	if (isBlinking) return
	const openness =
		smoothstep(age / 1.2) * smoothstep((EYES_OPEN_SECONDS - age) / 1.2)
	const { x, y } = EYE_SPOTS[turn % EYE_SPOTS.length]
	context.globalCompositeOperation = 'lighter'
	for (const side of [-1, 1]) {
		drawGlow(context, glow, {
			alpha: 0.5 * openness,
			radius: 3.4 * unit,
			x: x * width + side * 5 * unit,
			y: y * height,
		})
	}
	context.globalCompositeOperation = 'source-over'
	context.globalAlpha = 1
}

/** Patches drift across and come round again. Leaves the context opaque. */
function drawFog({
	bank,
	context,
	fog,
	stage: { height, unit, width },
	time,
}: {
	bank: FogBank
	context: CanvasRenderingContext2D
	fog: readonly HTMLCanvasElement[]
	stage: SceneStage
	time: number
}) {
	const { alpha, layer } = bank
	for (let index = 0; index < FOG_PATCHES; index += 1) {
		const patchWidth = (560 + index * 70) * unit
		const span = width + patchWidth
		const start = (index * 0.219 + layer * 0.1) * span
		const x = ((start + time * (2.2 + layer * 1.1)) % span) - patchWidth
		const lift = 0.5 + (index % 2) * 0.16
		context.globalAlpha =
			alpha * (0.85 + 0.15 * getDrift(time * 0.1, index + layer))
		context.drawImage(
			fog[(index + layer) % fog.length],
			x,
			height * bank.y - bank.height * unit * lift,
			patchWidth,
			bank.height * unit,
		)
	}
	context.globalAlpha = 1
}

/** Somebody is out there, taking about five minutes to walk over and back. */
function drawLantern({
	context,
	glow,
	stage: { height, unit, width },
	time,
}: {
	context: CanvasRenderingContext2D
	glow: HTMLCanvasElement
	stage: SceneStage
	time: number
}) {
	const x = width * (0.5 + 0.3 * Math.sin((time / 300) * TAU + 0.9))
	const y = height * 0.8 + getDrift(time * 0.3) * 4 * unit
	context.globalCompositeOperation = 'lighter'
	drawGlow(context, glow, {
		alpha: 0.34 + 0.03 * getDrift(time * 0.7),
		radius: 210 * unit,
		x,
		y,
	})
	drawGlow(context, glow, { alpha: 0.34, radius: 34 * unit, x, y })
	context.globalCompositeOperation = 'source-over'
}
