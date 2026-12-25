import type { SceneStage } from '../scene-kit/scene'

import {
	bakeLayer,
	type ColorStop,
	createRandom,
	fillCircle,
} from '../scene-kit/drawing'

/** The canvas around the egg, in egg radii, and where its middle sits. */
export const EGG_FRAME = {
	centerX: 1.6,
	centerY: 1.9,
	height: 3.4,
	width: 3.2,
} as const

const BASE_COLOR = '#8fb0b8'
const DEEP_COLOR = '#4d7480'
const PALE_COLOR = '#e2ecea'

/** Heights are in egg radii, from the middle. */
const STRIPES = [
	{ color: PALE_COLOR, height: -0.85 },
	{ color: PALE_COLOR, height: -0.5 },
	{ color: DEEP_COLOR, height: -0.15 },
	{ color: PALE_COLOR, height: 0.2 },
	{ color: PALE_COLOR, height: 0.55 },
]

// First light from the upper left, falling away to a cold shadow.
const SHADING: readonly ColorStop[] = [
	[0, 'rgba(255,232,200,.42)'],
	[0.3, 'rgba(255,220,190,.05)'],
	[0.62, 'rgba(18,18,34,.45)'],
	[1, 'rgba(10,12,26,.88)'],
]

/** A hand-painted egg, darkened for the hour before sunrise. */
export const bakeEasterEgg = ({
	radius,
	stage,
}: {
	radius: number
	stage: SceneStage
}): HTMLCanvasElement =>
	bakeLayer({
		height: radius * EGG_FRAME.height,
		paint: (context) => {
			context.translate(radius * EGG_FRAME.centerX, radius * EGG_FRAME.centerY)
			// Everything below is painted in egg radii.
			context.scale(radius, radius)
			clipToEgg(context)
			context.fillStyle = BASE_COLOR
			context.fillRect(-2, -2, 4, 4)
			for (const stripe of STRIPES) paintStripe(context, stripe)
			paintSpeckles(context)
			paintShading(context)
			context.fillStyle = 'rgba(16,17,28,.52)'
			context.fillRect(-2, -2, 4, 4)
		},
		stage,
		width: radius * EGG_FRAME.width,
	})

function clipToEgg(context: CanvasRenderingContext2D) {
	context.beginPath()
	context.moveTo(0, -1.34)
	context.bezierCurveTo(0.72, -1.34, 1, -0.2, 1, 0.22)
	context.bezierCurveTo(1, 0.82, 0.55, 1.12, 0, 1.12)
	context.bezierCurveTo(-0.55, 1.12, -1, 0.82, -1, 0.22)
	context.bezierCurveTo(-1, -0.2, -0.72, -1.34, 0, -1.34)
	context.clip()
}

function paintShading(context: CanvasRenderingContext2D) {
	const shading = context.createRadialGradient(-0.45, -0.75, 0.1, 0, 0, 1.7)
	for (const [offset, color] of SHADING) shading.addColorStop(offset, color)
	context.fillStyle = shading
	context.fillRect(-2, -2, 4, 4)

	// A thin edge of light.
	context.strokeStyle = 'rgba(255,206,160,.75)'
	context.lineWidth = 0.05
	context.beginPath()
	context.moveTo(-0.97, 0)
	context.bezierCurveTo(-0.95, -0.4, -0.68, -1.3, 0.05, -1.31)
	context.stroke()
}

function paintSpeckles(context: CanvasRenderingContext2D) {
	const random = createRandom(8)
	for (let index = 0; index < 40; index += 1) {
		context.fillStyle = `rgba(60,40,34,${random() * 0.16})`
		const x = (random() - 0.5) * 2
		const y = (random() - 0.5) * 2.6
		fillCircle(context, x, y, 0.02 * (0.5 + random()))
	}
}

function paintStripe(
	context: CanvasRenderingContext2D,
	{ color, height }: (typeof STRIPES)[number],
) {
	context.lineCap = 'round'
	context.strokeStyle = color
	context.lineWidth = 0.13
	context.beginPath()
	// Painted by hand, so nothing is quite even.
	for (let across = -1.1; across <= 1.1; across += 0.1) {
		const curve = (1 - across * across) * 0.2
		context.lineTo(across, height + curve + Math.sin(across * 9 + 1) * 0.012)
	}
	context.stroke()
}
