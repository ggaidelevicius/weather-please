import type { SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	type ColorStop,
	createRandom,
	createVerticalGradient,
	getDrift,
	TAU,
} from '../scene-kit/drawing'

/** In lamp units, with the middle of the bowl at the origin. */
export const LAMP_FRAME = { height: 90, left: 75, top: 44, width: 150 } as const

/** Where the wick meets the flame. */
export const WICK = { x: -50, y: -11 } as const

const CLAY_MARKS = 260
const GROOVES = [13, 17.5]

const OUTER_FLAME: readonly ColorStop[] = [
	[0, 'rgba(238,150,70,0)'],
	[0.4, 'rgba(238,166,82,.9)'],
	[0.8, 'rgba(210,122,54,.85)'],
	[1, 'rgba(92,84,140,.55)'],
]
const INNER_FLAME: readonly ColorStop[] = [
	[0, 'rgba(255,214,140,.1)'],
	[0.65, 'rgba(255,232,186,.95)'],
	[1, 'rgba(255,220,160,.2)'],
]

/** A small clay lamp, full of oil. */
export const bakeLamp = ({
	scale,
	stage,
}: {
	scale: number
	stage: SceneStage
}): HTMLCanvasElement =>
	bakeLayer({
		height: LAMP_FRAME.height * scale,
		paint: (context) => {
			context.scale(scale, scale)
			context.translate(LAMP_FRAME.left, LAMP_FRAME.top)
			paintBowl(context)
			paintOil(context)
			paintWick(context)
		},
		stage,
		width: LAMP_FRAME.width * scale,
	})

/** Expects a context in lamp units. */
export function drawFlame({
	context,
	time,
}: {
	context: CanvasRenderingContext2D
	time: number
}): void {
	const height = 31 + 2.4 * getDrift(time * 1.3, 1)
	const bend = 2.4 * getDrift(time * 0.8, 4)
	fillFlame({ bend, context, height, size: 1, stops: OUTER_FLAME })
	fillFlame({ bend, context, height, size: 0.68, stops: INNER_FLAME })
}

function fillFlame({
	bend,
	context,
	height,
	size,
	stops,
}: {
	bend: number
	context: CanvasRenderingContext2D
	height: number
	size: number
	stops: readonly ColorStop[]
}) {
	const { x, y } = WICK
	const base = y + 2
	const tall = height * size
	const width = 6.6 * size
	context.fillStyle = createVerticalGradient({
		bottom: base,
		context,
		stops,
		top: y - tall,
	})
	context.beginPath()
	context.moveTo(x, base)
	context.bezierCurveTo(
		x - width * 1.5,
		y - tall * 0.16,
		x - width * 0.8 + bend * 0.4,
		y - tall * 0.55,
		x + bend,
		y - tall,
	)
	context.bezierCurveTo(
		x + width * 0.75 + bend * 0.4,
		y - tall * 0.52,
		x + width * 1.5,
		y - tall * 0.16,
		x,
		base,
	)
	context.fill()
}

function paintBowl(context: CanvasRenderingContext2D) {
	context.fillStyle = 'rgba(3,2,4,.6)'
	context.beginPath()
	context.ellipse(3, 27, 47, 8, 0, 0, TAU)
	context.fill()

	const clay = context.createLinearGradient(-50, 0, 46, 30)
	clay.addColorStop(0, '#6e3a24')
	clay.addColorStop(0.35, '#8a4a2c')
	clay.addColorStop(0.7, '#5a2c1d')
	clay.addColorStop(1, '#2c1510')
	context.fillStyle = clay
	context.beginPath()
	context.moveTo(-52, -3)
	context.bezierCurveTo(-46, 22, -26, 29, 0, 29)
	context.bezierCurveTo(26, 29, 40, 20, 46, -2)
	context.bezierCurveTo(30, 9, -34, 9, -52, -3)
	context.fill()

	const random = createRandom(16)
	for (let index = 0; index < CLAY_MARKS; index += 1) {
		context.fillStyle =
			random() > 0.5 ? 'rgba(210,140,96,.13)' : 'rgba(20,8,6,.18)'
		const x = (random() - 0.5) * 78
		const y = 8 + random() * (18 - Math.abs(x) * 0.3)
		context.fillRect(x, y, 1 + random() * 2.4, 0.6)
	}

	context.strokeStyle = 'rgba(40,16,10,.6)'
	context.lineWidth = 1.1
	for (const y of GROOVES) {
		const inset = y - GROOVES[0]
		context.beginPath()
		context.moveTo(inset - 40, y - 1.6)
		context.quadraticCurveTo(0, y + 6, 37 - inset, y - 1.6)
		context.stroke()
	}
}

function paintOil(context: CanvasRenderingContext2D) {
	context.fillStyle = '#7f4529'
	context.beginPath()
	context.moveTo(-57, -6)
	context.bezierCurveTo(-40, -15, 34, -15, 47, -3)
	context.bezierCurveTo(32, 10, -34, 10, -57, -6)
	context.fill()

	const oil = context.createRadialGradient(-30, -4, 2, -18, -2, 56)
	oil.addColorStop(0, '#d18c42')
	oil.addColorStop(0.3, '#7c431f')
	oil.addColorStop(1, '#21100c')
	context.fillStyle = oil
	context.beginPath()
	context.moveTo(-49, -5.5)
	context.bezierCurveTo(-34, -11.5, 30, -11.5, 40, -3)
	context.bezierCurveTo(27, 6, -30, 6.5, -49, -5.5)
	context.fill()

	context.strokeStyle = 'rgba(222,150,98,.6)'
	context.lineWidth = 0.9
	context.beginPath()
	context.moveTo(-57, -6)
	context.bezierCurveTo(-34, 10, 32, 10, 47, -3)
	context.stroke()
}

function paintWick(context: CanvasRenderingContext2D) {
	context.lineCap = 'round'
	context.lineWidth = 2.6
	context.strokeStyle = '#c9b49a'
	context.beginPath()
	context.moveTo(-14, -1)
	context.quadraticCurveTo(-34, -1, -49, -9)
	context.stroke()
	context.strokeStyle = '#1b1010'
	context.beginPath()
	context.moveTo(-47, -8.4)
	context.lineTo(WICK.x, WICK.y)
	context.stroke()
}
