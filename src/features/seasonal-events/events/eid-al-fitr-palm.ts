import { clamp, lerp, mixColors, toCss, toRgb } from '../scene-kit/drawing'

const TRUNK_RINGS = 30
const FROND_COUNT = 17
const LEAFLETS_PER_SIDE = 22

/** A palm: a ringed trunk, and fronds made of separate leaflets. */
export function paintPalm({
	color,
	context,
	height,
	random,
	rim,
	x,
	y,
}: {
	color: string
	context: CanvasRenderingContext2D
	height: number
	random: () => number
	/** The color of the light on the leaflets. */
	rim: string
	x: number
	/** Where it meets the ground. */
	y: number
}): void {
	const topX = x + (random() - 0.5) * height * 0.22
	const topY = y - height * 0.76
	const ringColor = toCss(mixColors(toRgb(color), toRgb(rim), 0.22))
	const litColor = toCss(mixColors(toRgb(color), toRgb(rim), 0.55))

	context.lineCap = 'round'
	for (let ring = 0; ring < TRUNK_RINGS; ring += 1) {
		const rise = ring / TRUNK_RINGS
		const ringY = lerp(y, topY, rise)
		context.strokeStyle = ring % 2 ? color : ringColor
		context.lineWidth = height * lerp(0.034, 0.02, rise)
		context.beginPath()
		context.moveTo(lerp(x, topX, rise ** 1.6), ringY)
		context.lineTo(lerp(x, topX, (rise + 0.04) ** 1.6), ringY - height * 0.028)
		context.stroke()
	}

	for (let frond = 0; frond < FROND_COUNT; frond += 1) {
		const angle =
			-Math.PI / 2 +
			((frond / (FROND_COUNT - 1)) * 2 - 1) * 2.05 +
			(random() - 0.5) * 0.18
		const length = height * (0.3 + random() * 0.1)
		const endX = topX + Math.cos(angle) * length
		const endY = topY + Math.sin(angle) * length * 0.72 + length * 0.3
		const bendX = topX + Math.cos(angle) * length * 0.58
		const bendY = topY + Math.sin(angle) * length * 0.8 - length * 0.16
		const litShare = clamp(-Math.sin(angle)) * 0.5
		context.lineWidth = Math.max(0.5, height * 0.0062)
		for (let index = 1; index <= LEAFLETS_PER_SIDE; index += 1) {
			// Leaflets grow along a quadratic curve, and point the way it runs.
			const along = index / LEAFLETS_PER_SIDE
			const rest = 1 - along
			const stemX =
				rest * rest * topX + 2 * rest * along * bendX + along * along * endX
			const stemY =
				rest * rest * topY + 2 * rest * along * bendY + along * along * endY
			const direction = Math.atan2(
				2 * rest * (bendY - topY) + 2 * along * (endY - bendY),
				2 * rest * (bendX - topX) + 2 * along * (endX - bendX),
			)
			const leafletLength =
				height *
				0.095 *
				Math.sin(Math.PI * (0.12 + along * 0.82)) *
				(0.8 + random() * 0.4)
			for (const side of [-1, 1]) {
				const isLit = side < 0 && random() < litShare
				context.strokeStyle = isLit ? litColor : color
				context.beginPath()
				context.moveTo(stemX, stemY)
				context.lineTo(
					stemX + Math.cos(direction + side * 0.85) * leafletLength,
					stemY +
						Math.sin(direction + side * 0.85) * leafletLength +
						leafletLength * 0.28,
				)
				context.stroke()
			}
		}
	}
}
