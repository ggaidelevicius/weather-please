import { createLayer, TAU } from '../scene-kit/drawing'

type Mark = { context: CanvasRenderingContext2D; x: number; y: number }

export const SCREEN_WIDTH = 600
export const SCREEN_HEIGHT = 1050

/** The distance between one star and the next. */
const SPACING = 150
const STAR_POINTS = 16
const STAR_NOTCH = 0.765
const RAY_COUNT = 8
const LIGHT_COLOR = '#9fb4c6'

/** The light that a carved screen lets through, in a pointed arch. */
export function createScreenLight(): HTMLCanvasElement {
	const { canvas, context } = createLayer({
		height: SCREEN_HEIGHT,
		width: SCREEN_WIDTH,
	})
	context.fillStyle = LIGHT_COLOR
	traceArch(context)
	context.fill()

	// Every bar of the screen blocks the light.
	context.globalCompositeOperation = 'destination-out'
	for (let y = 0; y <= SCREEN_HEIGHT; y += SPACING) {
		for (let x = 0; x <= SCREEN_WIDTH; x += SPACING) {
			strokeStar({ context, lineWidth: 11, radius: SPACING / 2, x, y })
			strokeStar({ context, lineWidth: 5.5, radius: SPACING * 0.29, x, y })
			strokeRays({ context, x, y })
			strokeCross({ context, x: x + SPACING / 2, y: y + SPACING / 2 })
		}
	}
	return canvas
}

function strokeCross({ context, x, y }: Mark) {
	const size = SPACING * 0.13
	context.save()
	context.translate(x, y)
	context.lineWidth = 5
	context.beginPath()
	context.moveTo(0, -size)
	context.lineTo(size, 0)
	context.lineTo(0, size)
	context.lineTo(-size, 0)
	context.closePath()
	context.stroke()
	for (let arm = 0; arm < 4; arm += 1) {
		context.rotate(Math.PI / 2)
		context.beginPath()
		context.moveTo(0, -size)
		context.lineTo(0, -SPACING / 2)
		context.stroke()
	}
	context.restore()
}

/** Short bars that join the small star to the large one around it. */
function strokeRays({ context, x, y }: Mark) {
	context.lineWidth = 4.5
	for (let ray = 0; ray < RAY_COUNT; ray += 1) {
		const angle = ((ray + 0.5) / RAY_COUNT) * TAU
		const directionX = Math.cos(angle) * SPACING
		const directionY = Math.sin(angle) * SPACING
		context.beginPath()
		context.moveTo(x + directionX * 0.215, y + directionY * 0.215)
		context.lineTo(x + directionX * 0.385, y + directionY * 0.385)
		context.stroke()
	}
}

function strokeStar({
	context,
	lineWidth,
	radius,
	x,
	y,
}: Mark & { lineWidth: number; radius: number }) {
	context.lineWidth = lineWidth
	context.beginPath()
	for (let point = 0; point < STAR_POINTS; point += 1) {
		const angle = (point / STAR_POINTS) * TAU
		const reach = point % 2 ? radius * STAR_NOTCH : radius
		context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach)
	}
	context.closePath()
	context.stroke()
}

function traceArch(context: CanvasRenderingContext2D) {
	context.beginPath()
	context.moveTo(14, SCREEN_HEIGHT)
	context.lineTo(14, 330)
	context.bezierCurveTo(14, 170, 170, 110, 300, 10)
	context.bezierCurveTo(430, 110, 586, 170, 586, 330)
	context.lineTo(586, SCREEN_HEIGHT)
	context.closePath()
}
