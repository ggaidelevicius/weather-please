import { clamp, createLayer } from '../scene-kit/drawing'
import {
	createEclipsedMoon,
	type createTotalLunarEclipseArtwork,
	ECLIPSED_MOON_RADIUS,
} from './total-lunar-eclipse-artwork'

const SOURCE_SIZE = 320
const SOURCE_RADIUS = 158
const SIZE = 256
// The direction of the sun across the disc, in radians.
const SUN_ANGLE = -0.5

/** The moon ten days after new, just past half full. */
export function* createTenDayMoon(): Generator<
	undefined,
	HTMLCanvasElement,
	undefined
> {
	const { moon } = yield* createEclipsedMoon(1)
	yield
	const fullMoon = createSilverMoon(moon)
	yield
	const { canvas, context } = createLayer({ height: SIZE, width: SIZE })
	context.drawImage(fullMoon, -2, -2, SIZE + 4, SIZE + 4)
	const image = context.getImageData(0, 0, SIZE, SIZE)
	let index = 0
	for (let row = 0; row < SIZE; row += 1) {
		for (let column = 0; column < SIZE; column += 1) {
			const x = (column + 0.5 - SIZE / 2) / (SIZE / 2)
			const y = (row + 0.5 - SIZE / 2) / (SIZE / 2)
			const distance = Math.hypot(x, y)
			const facing = Math.sqrt(Math.max(0, 1 - distance * distance))
			const light = clamp(
				(x * Math.cos(SUN_ANGLE) + y * Math.sin(SUN_ANGLE)) * 0.68 +
					facing * 0.74,
			)
			const brightness = 0.035 + light ** 0.55
			image.data[index] *= brightness
			image.data[index + 1] *= brightness
			image.data[index + 2] *= brightness
			image.data[index + 3] =
				255 * clamp((1 - distance) * 60) * clamp(0.12 + light * 9)
			index += 4
		}
	}
	context.putImageData(image, 0, 0)
	return canvas
}

/** Turns the copper moon of the total lunar eclipse back to silver. */
function createSilverMoon(
	moon: ReturnType<typeof createTotalLunarEclipseArtwork>['moon'],
) {
	const { canvas, context } = createLayer({
		height: SOURCE_SIZE,
		width: SOURCE_SIZE,
	})
	const drawnSize = (SOURCE_RADIUS / ECLIPSED_MOON_RADIUS) * moon.width
	const corner = SOURCE_SIZE / 2 - drawnSize / 2
	context.drawImage(moon.canvas, corner, corner, drawnSize, drawnSize)
	const image = context.getImageData(0, 0, SOURCE_SIZE, SOURCE_SIZE)
	for (let index = 0; index < image.data.length; index += 4) {
		const brightness =
			clamp((image.data[index] * 0.5 + image.data[index + 1] * 0.5) / 150) **
			0.7
		image.data[index] = 70 + brightness * 172
		image.data[index + 1] = 72 + brightness * 168
		image.data[index + 2] = 80 + brightness * 152
	}
	context.putImageData(image, 0, 0)
	return canvas
}
