import { describe, expect, it } from 'vitest'

import { getGlassLook } from '../glass-look'

const HEIGHT = 10
const WIDTH = 40

const getLook = (getColor: (x: number) => readonly number[]) =>
	getGlassLook({
		cellSize: 12,
		height: HEIGHT,
		pixels: Array.from({ length: WIDTH * HEIGHT }, (_, index) => [
			...getColor(index % WIDTH),
			255,
		]).flat(),
		width: WIDTH,
	})

describe('getGlassLook', () => {
	it('is clearest, with its quietest text, over dark backgrounds', () => {
		expect(getLook(() => [20, 30, 60])).toEqual({
			textOpacity: 0.64,
			tint: 0.1,
		})
	})

	it('brightens the text before it darkens the glass', () => {
		const look = getLook(() => [70, 70, 70])

		expect(look.tint).toBe(0.1)
		expect(look.textOpacity).toBeGreaterThan(0.64)
		expect(look.textOpacity).toBeLessThan(0.8)
	})

	it('darkens the glass once the text is at its brightest', () => {
		const look = getLook(() => [150, 150, 150])

		expect(look.textOpacity).toBe(0.8)
		expect(look.tint).toBeGreaterThan(0.1)
	})

	it('darkens further as the background gets lighter', () => {
		const tints = [130, 170, 210, 255].map(
			(shade) => getLook(() => [shade, shade, shade]).tint,
		)

		expect(tints).toEqual(tints.toSorted((a, b) => a - b))
		expect(new Set(tints).size).toBe(tints.length)
		expect(tints.at(-1)).toBeLessThan(0.9)
	})

	it('keeps text readable over the lightest part of a background', () => {
		const half = getLook((x) => (x < WIDTH / 2 ? [200, 200, 200] : [0, 0, 0]))
		const whole = getLook(() => [200, 200, 200])

		expect(half.tint).toBeGreaterThan(whole.tint - 0.05)
	})

	it('ignores specks that the blur hides', () => {
		expect(getLook((x) => (x === 20 ? [90, 90, 90] : [10, 10, 10]))).toEqual(
			getLook(() => [10, 10, 10]),
		)
	})
})
