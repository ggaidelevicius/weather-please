import { TAU } from '../scene-kit/drawing'

export type Watcher = {
	hair: 'bob' | 'long' | 'short'
	/** Leans back on one hand, to the left or to the right. */
	leaningArm?: -1 | 1
	/** Turns the head, in radians. */
	nod: number
	/** Turns the whole body, in radians. */
	tilt: number
}

type Curve = readonly [
	controlX1: number,
	controlY1: number,
	controlX2: number,
	controlY2: number,
	x: number,
	y: number,
]

const TELESCOPE_ANGLE = -0.82
// How far each leg reaches sideways, and how thick it is.
const TRIPOD_LEGS = [
	{ reach: -0.2, thickness: 0.026 },
	{ reach: 0.05, thickness: 0.022 },
	{ reach: 0.22, thickness: 0.026 },
]

// Bodies are drawn one unit tall, with y pointing up from the seat.
const COAT_LEFT: readonly Curve[] = [
	[-0.285, 0, -0.29, 0.1, -0.262, 0.2],
	[-0.25, 0.3, -0.272, 0.4, -0.262, 0.49],
	[-0.252, 0.59, -0.19, 0.635, -0.115, 0.672],
	[-0.085, 0.69, -0.08, 0.72, -0.078, 0.78],
]
// This side sits a little lower, because nobody is symmetrical.
const COAT_RIGHT: readonly Curve[] = [
	[0.08, 0.71, 0.09, 0.675, 0.125, 0.65],
	[0.2, 0.61, 0.262, 0.56, 0.27, 0.46],
	[0.282, 0.36, 0.262, 0.28, 0.272, 0.19],
	[0.298, 0.1, 0.292, 0, 0.262, -0.03],
]
const SHORT_HAIR: readonly Curve[] = [
	[-0.1, 0.04, -0.124, 0.08, -0.123, 0.14],
	[-0.126, 0.225, -0.07, 0.262, 0.004, 0.262],
	[0.08, 0.262, 0.126, 0.22, 0.122, 0.14],
	[0.122, 0.08, 0.1, 0.04, 0.07, -0.01],
]
const BOB: readonly Curve[] = [
	[-0.155, 0.1, -0.15, 0.27, 0, 0.272],
	[0.15, 0.27, 0.155, 0.1, 0.135, -0.005],
]
const LONG_HAIR: readonly Curve[] = [
	[-0.118, 0.275, 0.118, 0.275, 0.115, 0.12],
	[0.112, 0.03, 0.175, -0.07, 0.15, -0.17],
	[0.148, -0.24, 0.09, -0.25, 0.06, -0.225],
	[0.02, -0.275, -0.05, -0.27, -0.075, -0.23],
	[-0.12, -0.25, -0.165, -0.2, -0.158, -0.13],
	[-0.17, -0.04, -0.112, 0.03, -0.115, 0.12],
]

/** A telescope on its tripod, aimed at the sky. */
export function drawTelescope({
	color,
	context,
	height,
	rimColor,
	x,
	y,
}: {
	color: string
	context: CanvasRenderingContext2D
	height: number
	rimColor: string
	x: number
	/** Where the tripod stands. */
	y: number
}): void {
	const top = y - height * 0.62
	context.lineCap = 'round'
	context.strokeStyle = color
	for (const leg of TRIPOD_LEGS) {
		context.lineWidth = height * leg.thickness
		context.beginPath()
		context.moveTo(x, top)
		context.lineTo(x + leg.reach * height, y)
		context.stroke()
	}
	context.lineWidth = height * 0.012
	context.beginPath()
	context.moveTo(x - 0.1 * height, y - height * 0.31)
	context.lineTo(x + 0.11 * height, y - height * 0.31)
	context.stroke()

	const fillPart = (left: number, up: number, width: number, depth: number) =>
		context.fillRect(height * left, height * up, height * width, height * depth)
	context.save()
	context.translate(x, top - height * 0.05)
	context.fillStyle = color
	fillPart(-0.03, 0, 0.06, 0.08)
	context.rotate(TELESCOPE_ANGLE)
	// The tube, its hood, the focuser, the eyepiece, and the finder scope.
	fillPart(-0.3, -0.042, 0.56, 0.084)
	fillPart(0.24, -0.056, 0.15, 0.112)
	fillPart(-0.37, -0.026, 0.09, 0.052)
	fillPart(-0.4, -0.085, 0.04, 0.085)
	fillPart(-0.12, -0.085, 0.2, 0.026)
	context.globalAlpha = 0.6
	context.fillStyle = rimColor
	context.fillRect(-height * 0.3, -height * 0.042, height * 0.54, 0.7)
	context.fillRect(height * 0.24, -height * 0.056, height * 0.15, 0.7)
	context.restore()
}

/** Someone sitting on the edge of a jetty in a thick coat, seen from behind. */
export function drawWatcher({
	color,
	context,
	size,
	watcher,
	x,
	y,
}: {
	color: string
	context: CanvasRenderingContext2D
	size: number
	watcher: Watcher
	x: number
	/** The height of the seat. */
	y: number
}): void {
	context.save()
	context.fillStyle = color
	context.translate(x, y)
	context.rotate(watcher.tilt)
	context.scale(size, -size)
	fillCoat(context)
	if (watcher.leaningArm) fillLeaningArm(context, watcher.leaningArm)
	fillCollar(context)

	context.translate(0, 0.74)
	context.rotate(-watcher.nod)
	context.beginPath()
	context.ellipse(0, 0.105, 0.108, 0.13, 0, 0, TAU)
	context.fill()
	fillHair(context, watcher.hair)
	context.restore()
}

function addCurves(
	context: CanvasRenderingContext2D,
	curves: readonly Curve[],
) {
	for (const curve of curves) context.bezierCurveTo(...curve)
}

function fillCoat(context: CanvasRenderingContext2D) {
	context.beginPath()
	context.moveTo(-0.26, -0.03)
	addCurves(context, COAT_LEFT)
	context.lineTo(0.078, 0.78)
	addCurves(context, COAT_RIGHT)
	context.fill()
}

/** Turned up against the cold. */
function fillCollar(context: CanvasRenderingContext2D) {
	context.beginPath()
	context.moveTo(-0.15, 0.64)
	context.bezierCurveTo(-0.135, 0.71, -0.115, 0.745, -0.1, 0.752)
	context.quadraticCurveTo(0, 0.77, 0.1, 0.748)
	context.bezierCurveTo(0.12, 0.735, 0.135, 0.7, 0.155, 0.63)
	context.fill()
}

function fillHair(context: CanvasRenderingContext2D, hair: Watcher['hair']) {
	context.beginPath()
	if (hair === 'long') {
		context.moveTo(-0.115, 0.12)
		addCurves(context, LONG_HAIR)
		context.fill()
		return
	}
	if (hair === 'bob') {
		context.moveTo(-0.13, 0)
		addCurves(context, BOB)
		context.quadraticCurveTo(0, -0.05, -0.13, 0)
		context.fill()
		return
	}
	// Close at the neck, so the ears show.
	context.moveTo(-0.07, -0.01)
	addCurves(context, SHORT_HAIR)
	context.fill()
	for (const side of [-1, 1]) {
		context.beginPath()
		context.ellipse(side * 0.122, 0.092, 0.018, 0.034, side * -0.2, 0, TAU)
		context.fill()
	}
}

function fillLeaningArm(context: CanvasRenderingContext2D, side: -1 | 1) {
	context.beginPath()
	context.moveTo(side * 0.12, 0.62)
	context.bezierCurveTo(side * 0.29, 0.6, side * 0.36, 0.42, side * 0.41, 0.26)
	context.bezierCurveTo(
		side * 0.44,
		0.16,
		side * 0.455,
		0.07,
		side * 0.46,
		0.03,
	)
	context.quadraticCurveTo(side * 0.53, 0.02, side * 0.52, -0.02)
	context.lineTo(side * 0.385, -0.02)
	context.bezierCurveTo(
		side * 0.375,
		0.12,
		side * 0.33,
		0.22,
		side * 0.25,
		0.33,
	)
	context.fill()
}
