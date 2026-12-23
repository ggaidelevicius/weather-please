import type { SeasonGround } from './season-land'
import type { SeasonTreePlacement } from './season-tree'

import {
	clamp,
	createGlow,
	createRandom,
	drawGlow,
	mixColors,
	TAU,
	toCss,
	toRgb,
} from '../scene-kit/drawing'
import { createSeasonLayer } from './season-layer'

export type SeasonLantern = {
	height: number
	x: number
	/** Where it stands on the ground. */
	y: number
}

const LANTERN_COLOR = '#ffb765'
export const LANTERN_LIGHT = toRgb(LANTERN_COLOR)

const METAL = '#0b0c11'
const LANTERN_HEIGHT = 21
/** Where the flame is, as a fraction of the height. */
export const FLAME_LEVEL = 0.46
const LIT_BLADE_COUNT = 1100
const TUFT_BLADE_COUNT = 300

/** One lantern, left out until the light comes back. */
export function createLantern({
	lantern: { height, x, y },
	unit,
}: {
	lantern: SeasonLantern
	unit: number
}): (params: { context: CanvasRenderingContext2D; time: number }) => void {
	const glow = createGlow(LANTERN_COLOR, 0.9)
	const flameY = y - height * FLAME_LEVEL
	return ({ context, time }) => {
		const flicker = 0.92 + 0.08 * Math.sin(time * 7) * Math.sin(time * 3.1)
		context.globalCompositeOperation = 'lighter'
		drawGlow(context, glow, {
			alpha: 0.3 * flicker,
			radius: 125 * unit,
			x,
			y: flameY,
		})
		// Light lies flat along the ground.
		context.globalAlpha = 0.34 * flicker
		context.drawImage(
			glow,
			x - 150 * unit,
			y - 12 * unit,
			300 * unit,
			44 * unit,
		)
		drawGlow(context, glow, {
			alpha: 0.6 * flicker,
			radius: 30 * unit,
			x,
			y: flameY,
		})
		context.globalCompositeOperation = 'source-over'
		context.globalAlpha = 1
		context.save()
		context.translate(x, y)
		context.scale(height, height)
		drawLanternBody({ context, flicker, time })
		context.restore()
	}
}

/** Grass in front of the lantern and the trunk, so both stand in it. */
export function createLanternTuft({
	bladeColor,
	ground,
	lantern,
	pixelRatio,
	tree,
	unit,
}: {
	bladeColor: string
	ground: SeasonGround
	lantern: SeasonLantern
	pixelRatio: number
	tree: SeasonTreePlacement
	unit: number
}): (context: CanvasRenderingContext2D) => void {
	const random = createRandom(43)
	const left = lantern.x - 30 * unit
	const width = tree.x + tree.size * 0.13 - left
	const top = tree.y - 22 * unit
	const height = 40 * unit
	const { canvas, context } = createSeasonLayer({ height, pixelRatio, width })
	const blade = toRgb(bladeColor)
	context.translate(-left, -top)
	context.lineCap = 'round'
	for (let index = 0; index < TUFT_BLADE_COUNT; index += 1) {
		const x = left + 6 * unit + random() * (width - 12 * unit)
		const y = Math.max(ground.getY(x), tree.y) + (2 + random() * 5) * unit
		const bladeHeight = (3.5 + random() * 6.5) * unit
		const lean = (random() - 0.42) * bladeHeight * 0.7
		const distance = Math.abs(x - lantern.x) / (95 * unit)
		const light = clamp(1 - distance) * random() ** 1.4 * 0.75
		context.strokeStyle = toCss(mixColors(blade, LANTERN_LIGHT, light), 0.95)
		context.lineWidth = (0.45 + random() * 0.45) * unit ** 0.5
		context.beginPath()
		context.moveTo(x, y)
		context.quadraticCurveTo(
			x + lean * 0.15,
			y - bladeHeight * 0.6,
			x + lean,
			y - bladeHeight,
		)
		context.stroke()
	}
	return (target) => target.drawImage(canvas, left, top, width, height)
}

/** Blades of grass around the lantern that catch its light. */
export function* paintLanternGrass({
	context,
	ground,
	lantern: { x: lanternX },
	unit,
}: {
	context: CanvasRenderingContext2D
	ground: SeasonGround
	lantern: SeasonLantern
	unit: number
}): Generator<undefined, void, undefined> {
	const random = createRandom(41)
	context.lineCap = 'round'
	for (let index = 0; index < LIT_BLADE_COUNT; index += 1) {
		if (index % 200 === 199) yield
		const angle = random() * TAU
		const distance = random() ** 0.75
		const x = lanternX + Math.cos(angle) * distance * 165 * unit
		const down = Math.abs(Math.sin(angle)) * distance * 46 * unit
		const y = ground.getY(x) + 2 + down
		const height = (3 + random() * 5 + down * 0.08) * unit
		const lean = (random() - 0.42) * height * 0.7
		context.strokeStyle = toCss(
			LANTERN_LIGHT,
			0.5 * (1 - distance) ** 1.5 * (0.25 + random() * 0.75),
		)
		context.lineWidth = (0.5 + random() * 0.5) * unit ** 0.5
		context.beginPath()
		context.moveTo(x + lean * 0.4, y - height * 0.45)
		context.quadraticCurveTo(
			x + lean * 0.6,
			y - height * 0.75,
			x + lean,
			y - height,
		)
		context.stroke()
	}
}

export function placeLantern({
	ground,
	tree,
	unit,
}: {
	ground: SeasonGround
	tree: SeasonTreePlacement
	unit: number
}): SeasonLantern {
	const x = tree.x - tree.size * 0.135
	return { height: LANTERN_HEIGHT * unit, x, y: ground.getY(x) + 3 * unit }
}

/** A hurricane lantern, one unit tall and standing on the origin. */
function drawLanternBody({
	context,
	flicker,
	time,
}: {
	context: CanvasRenderingContext2D
	flicker: number
	time: number
}) {
	const flameTop = -0.6 - 0.025 * Math.sin(time * 9) * Math.sin(time * 4.3)

	const glass = context.createRadialGradient(0, -0.45, 0, 0, -0.45, 0.25)
	glass.addColorStop(0, `rgba(255,226,164,${0.95 * flicker})`)
	glass.addColorStop(0.45, `rgba(255,178,92,${0.62 * flicker})`)
	glass.addColorStop(1, 'rgba(196,108,48,.34)')
	context.fillStyle = glass
	context.beginPath()
	context.moveTo(-0.1, -0.26)
	context.bezierCurveTo(-0.25, -0.36, -0.21, -0.54, -0.1, -0.68)
	context.lineTo(0.1, -0.68)
	context.bezierCurveTo(0.21, -0.54, 0.25, -0.36, 0.1, -0.26)
	context.closePath()
	context.fill()

	context.fillStyle = '#fff6dc'
	context.beginPath()
	context.moveTo(0, flameTop)
	context.bezierCurveTo(0.07, -0.47, 0.055, -0.36, 0, -0.35)
	context.bezierCurveTo(-0.055, -0.36, -0.07, -0.47, 0, flameTop)
	context.fill()

	// The oil tank, burner, and chimney.
	context.fillStyle = METAL
	context.beginPath()
	context.moveTo(-0.24, 0)
	context.quadraticCurveTo(-0.27, -0.14, -0.17, -0.18)
	context.lineTo(-0.11, -0.27)
	context.lineTo(0.11, -0.27)
	context.lineTo(0.17, -0.18)
	context.quadraticCurveTo(0.27, -0.14, 0.24, 0)
	context.closePath()
	context.fill()
	context.beginPath()
	context.moveTo(-0.13, -0.67)
	context.lineTo(-0.09, -0.77)
	context.lineTo(-0.09, -0.83)
	context.quadraticCurveTo(0, -0.93, 0.09, -0.83)
	context.lineTo(0.09, -0.77)
	context.lineTo(0.13, -0.67)
	context.closePath()
	context.fill()

	// The frame, the wire around the glass, and the handle.
	context.strokeStyle = METAL
	context.lineWidth = 0.036
	context.beginPath()
	for (const side of [-1, 1]) {
		context.moveTo(side * 0.2, -0.14)
		context.bezierCurveTo(
			side * 0.34,
			-0.34,
			side * 0.31,
			-0.68,
			side * 0.08,
			-0.79,
		)
	}
	context.stroke()
	context.lineWidth = 0.018
	context.beginPath()
	context.moveTo(-0.2, -0.45)
	context.quadraticCurveTo(0, -0.4, 0.2, -0.45)
	context.moveTo(-0.27, -0.6)
	context.bezierCurveTo(-0.3, -1.16, 0.3, -1.16, 0.27, -0.6)
	context.stroke()

	// Its own light, along the top of the tank and the lip of the chimney.
	context.strokeStyle = `rgba(255,190,112,${0.75 * flicker})`
	context.lineWidth = 0.026
	context.beginPath()
	context.moveTo(-0.17, -0.185)
	context.quadraticCurveTo(0, -0.215, 0.17, -0.185)
	context.moveTo(-0.12, -0.67)
	context.lineTo(0.12, -0.67)
	context.stroke()
}
