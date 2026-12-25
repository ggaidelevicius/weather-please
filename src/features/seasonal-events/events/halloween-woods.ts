import type { SceneStage } from '../scene-kit/scene'

import {
	clamp,
	createRandom,
	createStageLayer,
	toCss,
	toRgb,
} from '../scene-kit/drawing'

export type TrunkRow = {
	/** Strokes of bark for each unit of width. None for trees lost in the fog. */
	barkDensity: number
	color: string
	light: string
	/** The middle of each trunk, as a fraction of the stage width. */
	positions: readonly number[]
	width: number
}

type Limb = {
	angle: number
	depth: number
	length: number
	width: number
	x: number
	y: number
}

type Trunk = {
	/** Half its width at a height. Each side is uneven in its own way. */
	getHalfWidth: (y: number, side: 1 | 2) => number
	getMiddle: (y: number) => number
	width: number
}

const EDGE_STEP = 6
const LIMBS_PER_TRUNK = 3
const LIMB_STEPS = 9
const MAX_LIMB_DEPTH = 3
const BARK_SHADOW = 'rgba(2,3,4,.42)'

/** Paints rows of trunks from one shared source of randomness. */
export function createWoodsPainter(
	stage: SceneStage,
): (row: TrunkRow) => HTMLCanvasElement {
	const random = createRandom(66)
	return (row) => {
		const { canvas, context } = createStageLayer(stage)
		for (const position of row.positions) {
			const trunk = createTrunk({ position, random, stage, width: row.width })
			context.fillStyle = row.color
			fillTrunk({ context, stage, trunk })
			paintBark({ context, random, row, stage, trunk })
			paintLimbs({ color: row.color, context, random, stage, trunk })
		}
		return canvas
	}
}

function createTrunk({
	position,
	random,
	stage: { height, unit, width: stageWidth },
	width: rowWidth,
}: {
	position: number
	random: () => number
	stage: SceneStage
	width: number
}): Trunk {
	const width = rowWidth * unit * (0.7 + random() * 0.6)
	const lean = (random() - 0.5) * 46 * unit
	const phase = random() * 50
	return {
		getHalfWidth: (y, side) => {
			const flare = Math.exp((y - height * 0.985) / (34 * unit)) * 0.6
			return (
				(width / 2) * (0.72 + 0.28 * (y / height) + flare) +
				Math.sin(y * 0.03 + phase * side) * width * 0.022
			)
		},
		getMiddle: (y) =>
			position * stageWidth +
			lean * (1 - y / height) +
			Math.sin(y * 0.006 + phase) * width * 0.16,
		width,
	}
}

function drawLimb({
	context,
	limb,
	random,
	unit,
}: {
	context: CanvasRenderingContext2D
	limb: Limb
	random: () => number
	unit: number
}) {
	const { depth, length, width } = limb
	const stepLength = length / LIMB_STEPS
	let { angle, x, y } = limb
	for (let step = 0; step < LIMB_STEPS; step += 1) {
		const nextX = x + Math.cos(angle) * stepLength
		const nextY = y + Math.sin(angle) * stepLength
		context.lineWidth = Math.max(
			0.5 * unit,
			width * (1 - (step / LIMB_STEPS) * 0.7),
		)
		context.beginPath()
		context.moveTo(x, y)
		context.lineTo(nextX, nextY)
		context.stroke()
		x = nextX
		y = nextY
		angle += (random() - 0.5) * 0.42
		if (depth < MAX_LIMB_DEPTH && step > 1 && random() < 0.36) {
			const side = random() > 0.5 ? 1 : -1
			drawLimb({
				context,
				limb: {
					angle: angle + side * (0.5 + random() * 0.5),
					depth: depth + 1,
					length: length * 0.5,
					width: width * 0.5,
					x,
					y,
				},
				random,
				unit,
			})
		}
	}
}

function fillTrunk({
	context,
	stage: { height },
	trunk: { getHalfWidth, getMiddle },
}: {
	context: CanvasRenderingContext2D
	stage: SceneStage
	trunk: Trunk
}) {
	context.beginPath()
	for (let y = -10; y <= height + 10; y += EDGE_STEP) {
		context.lineTo(getMiddle(y) - getHalfWidth(y, 1), y)
	}
	for (let y = height + 10; y >= -10; y -= EDGE_STEP) {
		context.lineTo(getMiddle(y) + getHalfWidth(y, 2), y)
	}
	context.fill()
}

function paintBark({
	context,
	random,
	row: { barkDensity, light },
	stage: { height, unit },
	trunk: { getHalfWidth, getMiddle, width },
}: {
	context: CanvasRenderingContext2D
	random: () => number
	row: TrunkRow
	stage: SceneStage
	trunk: Trunk
}) {
	const lightColor = toRgb(light)
	for (let index = 0; index < barkDensity * width; index += 1) {
		const y = random() * height
		const across = random() * 2 - 1
		const length = (8 + random() * 34) * unit
		// The left side of every trunk catches a little light.
		const brightness = clamp(-across * 0.75 + (random() - 0.45) * 0.5)
		const reach = getHalfWidth(y, 1) * 0.92
		context.strokeStyle =
			brightness > 0.1 ? toCss(lightColor, brightness * 0.34) : BARK_SHADOW
		context.lineWidth = (0.5 + random() * 1.1) * unit
		context.beginPath()
		context.moveTo(getMiddle(y) + across * reach, y)
		context.quadraticCurveTo(
			getMiddle(y + length / 2) + (across + (random() - 0.5) * 0.12) * reach,
			y + length / 2,
			getMiddle(y + length) + across * reach,
			y + length,
		)
		context.stroke()
	}
}

function paintLimbs({
	color,
	context,
	random,
	stage: { height, unit },
	trunk: { getHalfWidth, getMiddle, width },
}: {
	color: string
	context: CanvasRenderingContext2D
	random: () => number
	stage: SceneStage
	trunk: Trunk
}) {
	context.lineCap = 'round'
	context.strokeStyle = color
	for (let index = 0; index < LIMBS_PER_TRUNK; index += 1) {
		const y = height * (0.05 + random() * 0.42)
		const side = random() > 0.5 ? 1 : -1
		const rise = side * (0.25 + random() * 0.5)
		drawLimb({
			context,
			limb: {
				angle: (side > 0 ? 0 : Math.PI) - rise,
				depth: 0,
				length: width * (2 + random() * 2.4),
				width: width * 0.24,
				x: getMiddle(y) + side * getHalfWidth(y, 1) * 0.7,
				y,
			},
			random,
			unit,
		})
	}
}
