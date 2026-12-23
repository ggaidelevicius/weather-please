import {
	clamp,
	type Color,
	lerp,
	mixColors,
	TAU,
	toCss,
	toRgb,
} from './drawing'

/** A bush or a distant tree: many small leaves, shaded as rounded masses. */
export function drawBush({
	context,
	dark,
	density = 1,
	hasTrunk = true,
	height,
	leafSize = 1,
	light = [-0.7, -0.7],
	lit,
	mid,
	random,
	width,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	dark: string
	density?: number
	hasTrunk?: boolean
	height: number
	leafSize?: number
	/** Points towards the light. */
	light?: readonly [x: number, y: number]
	lit: string
	mid: string
	random: () => number
	width: number
	x: number
	/** Where it meets the ground. */
	y: number
}): void {
	const tones = [toRgb(dark), toRgb(mid), toRgb(lit)] as const
	const lobes = Array.from({ length: 5 + Math.floor(random() * 4) }, () => {
		const rise = random()
		return {
			// Object fields are evaluated in order, and each draws a random number.
			x: x + (random() - 0.5) * width * 0.74 * (1 - rise * 0.45),
			y: y - height * (0.34 + rise * 0.42),
			...createLobeRadii({ height, random, width }),
		}
	}).sort((first, second) => second.y - first.y)

	if (hasTrunk) {
		context.strokeStyle = dark
		context.lineCap = 'round'
		context.lineWidth = Math.max(0.7, width * 0.035)
		for (const lobe of lobes.slice(0, 4)) {
			context.beginPath()
			context.moveTo(x, y)
			context.quadraticCurveTo(x, y - height * 0.25, lobe.x, lobe.y)
			context.stroke()
		}
	}

	const middle = y - height * 0.52
	for (const lobe of lobes) {
		const mass =
			((lobe.x - x) / width) * light[0] +
			((lobe.y - middle) / height) * light[1]
		const count = Math.round(
			(lobe.radiusX * lobe.radiusY * 0.9 * density) / leafSize,
		)
		for (let index = 0; index < count; index += 1) {
			const angle = random() * TAU
			const distance = Math.sqrt(random()) * (0.9 + random() * 0.22)
			const across = Math.cos(angle) * distance
			const down = Math.sin(angle) * distance
			const brightness = clamp(
				0.36 +
					(across * light[0] + down * light[1]) * 0.42 +
					mass * 0.55 +
					(random() - 0.5) * 0.4,
			)
			context.fillStyle = toCss(shade(tones, brightness))
			context.beginPath()
			context.ellipse(
				lobe.x + across * lobe.radiusX,
				lobe.y + down * lobe.radiusY,
				leafSize * (0.6 + random() * 0.6),
				leafSize * (0.4 + random() * 0.35),
				random() * 3,
				0,
				TAU,
			)
			context.fill()
		}
	}
}

const createLobeRadii = ({
	height,
	random,
	width,
}: {
	height: number
	random: () => number
	width: number
}) => ({
	radiusX: width * (0.17 + random() * 0.12),
	radiusY: height * (0.17 + random() * 0.1),
})

const shade = (tones: readonly [Color, Color, Color], brightness: number) =>
	brightness < 0.5
		? mixColors(tones[0], tones[1], brightness * 2)
		: mixColors(tones[1], tones[2], lerp(-1, 1, brightness))
