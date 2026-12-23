import type { SceneStage } from '../scene-kit/scene'

import { bakeLayer, type ColorStop, fillCircle } from '../scene-kit/drawing'

/** The canvas around an egg, in egg radii, and where the egg's middle sits. */
export const EGG_FRAME = {
	centerX: 1.6,
	centerY: 1.9,
	height: 3.4,
	width: 3.2,
} as const

type EggPaint = {
	context: CanvasRenderingContext2D
	paletteIndex: number
	radius: number
	random: () => number
}

const EGG_PALETTES = [
	{ base: '#d9a7a0', deep: '#a45f63', pale: '#f4dcd2' },
	{ base: '#8fb0b8', deep: '#4d7480', pale: '#e2ecea' },
	{ base: '#dcc079', deep: '#a07a35', pale: '#f7ebc8' },
	{ base: '#a9a0c6', deep: '#665c8c', pale: '#e6e0f0' },
	{ base: '#9fb88c', deep: '#5e7a4f', pale: '#e5edd6' },
]

const EGG_PATTERNS = [paintDots, paintStripes, paintZigzag]

const STRIPE_HEIGHTS = [-0.85, -0.5, -0.15, 0.2, 0.55]
const MIDDLE_STRIPE = -0.15

// Low sun from the upper left, falling away to a cold shadow.
const EGG_SHADING: readonly ColorStop[] = [
	[0, 'rgba(255,232,200,.42)'],
	[0.3, 'rgba(255,220,190,.05)'],
	[0.62, 'rgba(18,18,34,.45)'],
	[1, 'rgba(10,12,26,.88)'],
]

export function bakeEasterEgg({
	paletteIndex,
	radius,
	random,
	stage,
}: {
	paletteIndex: number
	radius: number
	random: () => number
	stage: SceneStage
}): HTMLCanvasElement {
	return bakeLayer({
		height: radius * EGG_FRAME.height,
		paint: (context) => {
			context.translate(radius * EGG_FRAME.centerX, radius * EGG_FRAME.centerY)
			clipToEgg(context, radius)
			context.fillStyle = getPalette(paletteIndex).base
			context.fillRect(-radius * 2, -radius * 2, radius * 4, radius * 4)

			context.lineCap = 'round'
			const paintPattern = EGG_PATTERNS[paletteIndex % EGG_PATTERNS.length]
			paintPattern({ context, paletteIndex, radius, random })
			paintSpeckles({ context, radius, random })
			shadeEgg(context, radius)
		},
		stage,
		width: radius * EGG_FRAME.width,
	})
}

function clipToEgg(context: CanvasRenderingContext2D, radius: number) {
	context.beginPath()
	context.moveTo(0, -radius * 1.34)
	context.bezierCurveTo(
		radius * 0.72,
		-radius * 1.34,
		radius,
		-radius * 0.2,
		radius,
		radius * 0.22,
	)
	context.bezierCurveTo(
		radius,
		radius * 0.82,
		radius * 0.55,
		radius * 1.12,
		0,
		radius * 1.12,
	)
	context.bezierCurveTo(
		-radius * 0.55,
		radius * 1.12,
		-radius,
		radius * 0.82,
		-radius,
		radius * 0.22,
	)
	context.bezierCurveTo(
		-radius,
		-radius * 0.2,
		-radius * 0.72,
		-radius * 1.34,
		0,
		-radius * 1.34,
	)
	context.clip()
}

function getPalette(paletteIndex: number) {
	return EGG_PALETTES[paletteIndex % EGG_PALETTES.length]
}

/** Heights and line widths are in egg radii. */
function paintBand(
	{ context, paletteIndex, radius }: EggPaint,
	{
		color,
		height,
		lineWidth,
	}: { color: string; height: number; lineWidth: number },
) {
	context.strokeStyle = color
	context.lineWidth = lineWidth * radius
	context.beginPath()
	// Painted by hand, so nothing is quite even.
	for (let across = -1.1; across <= 1.1; across += 0.1) {
		context.lineTo(
			across * radius,
			height * radius +
				(1 - across * across) * radius * 0.2 +
				Math.sin(across * 9 + paletteIndex) * radius * 0.012,
		)
	}
	context.stroke()
}

function paintDots(egg: EggPaint) {
	const { context, paletteIndex, radius, random } = egg
	const { deep, pale } = getPalette(paletteIndex)
	paintBand(egg, { color: pale, height: -0.62, lineWidth: 0.1 })
	paintBand(egg, { color: pale, height: 0.42, lineWidth: 0.1 })
	context.fillStyle = deep
	for (let across = -0.85; across < 0.9; across += 0.24) {
		fillCircle(
			context,
			across * radius,
			(-0.1 + (1 - across * across) * 0.2) * radius,
			radius * (0.07 + random() * 0.015),
		)
	}
	paintBand(egg, { color: deep, height: -0.4, lineWidth: 0.035 })
	paintBand(egg, { color: deep, height: 0.22, lineWidth: 0.035 })
}

function paintSpeckles({
	context,
	radius,
	random,
}: Omit<EggPaint, 'paletteIndex'>) {
	for (let index = 0; index < 40; index += 1) {
		context.fillStyle = `rgba(60,40,34,${random() * 0.16})`
		fillCircle(
			context,
			(random() - 0.5) * radius * 2,
			(random() - 0.5) * radius * 2.6,
			radius * 0.02 * (0.5 + random()),
		)
	}
}

function paintStripes(egg: EggPaint) {
	const { deep, pale } = getPalette(egg.paletteIndex)
	for (const height of STRIPE_HEIGHTS) {
		paintBand(egg, {
			color: height === MIDDLE_STRIPE ? deep : pale,
			height,
			lineWidth: 0.13,
		})
	}
}

function paintZigzag(egg: EggPaint) {
	const { context, paletteIndex, radius } = egg
	const { deep, pale } = getPalette(paletteIndex)
	context.strokeStyle = pale
	context.lineWidth = radius * 0.075
	context.beginPath()
	let isLow = false
	for (let across = -1.1; across <= 1.1; across += 0.2) {
		context.lineTo(
			across * radius,
			(-0.2 + (1 - across * across) * 0.2 + (isLow ? 0.16 : -0.16)) * radius,
		)
		isLow = !isLow
	}
	context.stroke()
	paintBand(egg, { color: deep, height: -0.62, lineWidth: 0.06 })
	paintBand(egg, { color: deep, height: 0.36, lineWidth: 0.06 })
}

function shadeEgg(context: CanvasRenderingContext2D, radius: number) {
	const shading = context.createRadialGradient(
		-radius * 0.45,
		-radius * 0.75,
		radius * 0.1,
		0,
		0,
		radius * 1.7,
	)
	for (const [offset, color] of EGG_SHADING) {
		shading.addColorStop(offset, color)
	}
	context.fillStyle = shading
	context.fillRect(-radius * 2, -radius * 2, radius * 4, radius * 4)

	// A thin edge of sunlight.
	context.strokeStyle = 'rgba(255,206,160,.75)'
	context.lineWidth = radius * 0.05
	context.beginPath()
	context.moveTo(-radius * 0.97, 0)
	context.bezierCurveTo(
		-radius * 0.95,
		-radius * 0.4,
		-radius * 0.68,
		-radius * 1.3,
		radius * 0.05,
		-radius * 1.31,
	)
	context.stroke()
}
