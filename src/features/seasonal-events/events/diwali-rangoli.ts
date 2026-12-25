import {
	createLayer,
	createRandom,
	fillCircle,
	lerp,
	TAU,
} from '../scene-kit/drawing'

type PetalRing = {
	color: string
	count: number
	from: number
	/** Turns the ring by this part of one petal. */
	offset?: number
	to: number
	width: number
}

const SIZE = 1100
const PALE = '#d8c2ac'
const PALE_DOT = '#e2cfb8'
const OUTLINE = 'rgba(228,206,184,.85)'

const GRAIN_COUNT = 52_000
const GRAINS_PER_SLICE = 6000

/** A round pattern of colored powder, seen from straight above. */
export function* paintRangoli(): Generator<
	undefined,
	HTMLCanvasElement,
	undefined
> {
	const { canvas, context } = createLayer({ height: SIZE, width: SIZE })
	context.translate(SIZE / 2, SIZE / 2)
	paintPetals(context, {
		color: '#7d3450',
		count: 16,
		from: 392,
		to: 520,
		width: 58,
	})
	paintPetals(context, {
		color: '#b0702c',
		count: 16,
		from: 300,
		offset: 0.5,
		to: 440,
		width: 50,
	})
	strokeRing(context, { color: PALE, lineWidth: 9, radius: 306 })
	paintPetals(context, {
		color: '#36685f',
		count: 16,
		from: 196,
		to: 292,
		width: 32,
	})
	paintDots(context, { color: PALE_DOT, count: 32, distance: 318, radius: 6 })
	paintPetals(context, {
		color: '#8e3f58',
		count: 8,
		from: 96,
		offset: 0.5,
		to: 240,
		width: 56,
	})
	strokeRing(context, { color: PALE, lineWidth: 7, radius: 112 })
	paintDots(context, { color: PALE_DOT, count: 16, distance: 268, radius: 6 })
	paintDots(context, { color: PALE, count: 16, distance: 532, radius: 6.5 })
	yield
	yield* scatterPowder(context)
	return canvas
}

function paintDots(
	context: CanvasRenderingContext2D,
	{
		color,
		count,
		distance,
		radius,
	}: { color: string; count: number; distance: number; radius: number },
) {
	context.fillStyle = color
	for (let index = 0; index < count; index += 1) {
		const angle = (index / count) * TAU
		const x = Math.cos(angle) * distance
		const y = Math.sin(angle) * distance
		fillCircle(context, x, y, radius)
	}
}

function paintPetals(
	context: CanvasRenderingContext2D,
	{ color, count, from, offset = 0, to, width }: PetalRing,
) {
	const nearY = -lerp(from, to, 0.35)
	const farY = -lerp(from, to, 0.8)
	context.fillStyle = color
	context.strokeStyle = OUTLINE
	context.lineWidth = 3.4
	for (let index = 0; index < count; index += 1) {
		context.save()
		context.rotate(((index + offset) / count) * TAU)
		context.beginPath()
		context.moveTo(0, -from)
		context.bezierCurveTo(width, nearY, width * 0.72, farY, 0, -to)
		context.bezierCurveTo(-width * 0.72, farY, -width, nearY, 0, -from)
		context.fill()
		context.stroke()
		context.restore()
	}
}

/** Takes out thousands of specks, because it is powder and not paint. */
function* scatterPowder(
	context: CanvasRenderingContext2D,
): Generator<undefined, void, undefined> {
	const random = createRandom(15)
	context.globalCompositeOperation = 'destination-out'
	for (let index = 0; index < GRAIN_COUNT; index += 1) {
		if (index % GRAINS_PER_SLICE === 0) yield
		context.fillStyle = `rgba(0,0,0,${random() * 0.62})`
		const size = 0.8 + random() * 2.4
		const x = (random() - 0.5) * SIZE
		const y = (random() - 0.5) * SIZE
		context.fillRect(x, y, size, size)
	}
}

function strokeRing(
	context: CanvasRenderingContext2D,
	{
		color,
		lineWidth,
		radius,
	}: { color: string; lineWidth: number; radius: number },
) {
	context.strokeStyle = color
	context.lineWidth = lineWidth
	context.beginPath()
	context.arc(0, 0, radius, 0, TAU)
	context.stroke()
}
