import type { SceneStage } from '../scene-kit/scene'
import type { EidLamp } from './eid-town'

import { createVerticalGradient } from '../scene-kit/drawing'

type Roof = {
	context: CanvasRenderingContext2D
	random: () => number
	/** One reference unit at the distance of this row. */
	size: number
	width: number
	x: number
	y: number
}

const WINDOW_RECESS = 'rgba(5,6,12,.34)'
const COOL_LAMP = '#d8f0dc'
const WARM_LAMP = '#ffd596'
/**
 * Flat roofs with parapets, stairheads, water tanks, aerials, and washing
 * lines. Returns the lamps in their windows.
 */
export function paintFitrRooftops({
	bottomColor,
	context,
	ground,
	isNear,
	litShare,
	mosqueX,
	random,
	size,
	stage,
	topColor,
}: {
	bottomColor: string
	context: CanvasRenderingContext2D
	ground: number
	/** The near row stays low and bare in front of the mosque. */
	isNear: boolean
	/** The share of windows with a lamp in them. */
	litShare: number
	mosqueX: number
	random: () => number
	size: number
	stage: SceneStage
	topColor: string
}): EidLamp[] {
	const lamps: EidLamp[] = []
	const scale = size * (isNear ? 1 : 0.55)
	let x = -30
	while (x < stage.width + 20) {
		const width = (40 + random() * 66) * scale
		const isBelowMosque =
			isNear && Math.abs(x + width / 2 - mosqueX) < 118 * size
		const height =
			(isBelowMosque ? 6 + random() * 5 : 12 + random() * 30) * scale
		const y = ground - height
		context.fillStyle = createVerticalGradient({
			bottom: ground + 46 * stage.unit,
			context,
			stops: [
				[0, topColor],
				[1, bottomColor],
			],
			top: y,
		})
		context.fillRect(x, y, width + 1, stage.height - y)
		context.fillRect(x - scale, y - 3 * scale, width + 2 * scale, 3.4 * scale)

		const roof = { context, random, size: scale, width, x, y }
		if (!isBelowMosque) paintRoofFeature({ isNear, roof })
		lamps.push(...paintWindows({ litShare, roof }))
		x += width
	}
	return lamps
}

function paintAerial({ context, size, width, x, y }: Roof) {
	const mastX = x + width * 0.7
	context.fillRect(mastX, y - 20 * size, 0.9, 18 * size)
	for (const [rise, length] of [
		[19, 9],
		[16, 7],
		[13, 5],
	]) {
		context.fillRect(
			mastX - (length * size) / 2,
			y - rise * size,
			length * size,
			0.8,
		)
	}
}

function paintRoofFeature({ isNear, roof }: { isNear: boolean; roof: Roof }) {
	const choice = roof.random()
	if (choice < 0.26) paintStairhead(roof)
	else if (choice < 0.42) paintWaterTank(roof)
	else if (choice < 0.54) paintSmallDome(roof)
	else if (choice < 0.72) paintAerial(roof)
	else if (choice < 0.84 && isNear) paintWashingLine(roof)
}

function paintSmallDome({ context, size, width, x, y }: Roof) {
	context.beginPath()
	context.arc(x + width * 0.5, y - 2 * size, 10 * size, Math.PI, 0)
	context.fill()
}

function paintStairhead({ context, size, width, x, y }: Roof) {
	context.fillRect(x + width * 0.14, y - 14 * size, width * 0.34, 14 * size)
	context.fillRect(x + width * 0.12, y - 15.4 * size, width * 0.38, 2 * size)
}

function paintWashingLine({ context, random, size, width, x, y }: Roof) {
	context.fillRect(x + width * 0.1, y - 13 * size, 1, 11 * size)
	context.fillRect(x + width * 0.8, y - 13 * size, 1, 11 * size)
	context.fillRect(x + width * 0.1, y - 12 * size, width * 0.7, 0.7)
	for (let index = 0; index < 5; index += 1) {
		context.fillRect(
			x + width * (0.16 + index * 0.12),
			y - 12 * size,
			width * 0.08,
			(4 + random() * 4) * size,
		)
	}
}

function paintWaterTank({ context, size, width, x, y }: Roof) {
	const left = x + width * 0.5
	for (const leg of [0, 7, 14]) {
		context.fillRect(left + leg * size, y - 8 * size, 1, 6 * size)
	}
	context.beginPath()
	context.roundRect(
		left - 1.5 * size,
		y - 16 * size,
		18 * size,
		9 * size,
		2 * size,
	)
	context.fill()
}

function paintWindows({
	litShare,
	roof,
}: {
	litShare: number
	roof: Roof
}): EidLamp[] {
	const { context, random, size, width } = roof
	const lamps: EidLamp[] = []
	const count = Math.max(1, Math.floor(width / (13 * size)))
	context.fillStyle = WINDOW_RECESS
	for (let index = 0; index < count; index += 1) {
		const x = roof.x + ((index + 0.5) * width) / count
		const y = roof.y + (10 + Math.floor(random() * 2) * 13) * size
		context.beginPath()
		context.roundRect(x - 2 * size, y - 3.4 * size, 4 * size, 6.6 * size, [
			2 * size,
			2 * size,
			0,
			0,
		])
		context.fill()
		if (random() >= litShare) continue
		const litAt = 5 + random() * 9
		const color = random() > 0.85 ? COOL_LAMP : WARM_LAMP
		lamps.push({ color, isArch: false, litAt, size, x, y })
	}
	return lamps
}
