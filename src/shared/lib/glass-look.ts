export const GLASS_BLUR = 36
export const GLASS_SATURATION = 1.35
export const GLASS_TINT_COLOR = [30, 31, 36] as const

const MINIMUM_TINT = 0.1
const MAXIMUM_TINT = 0.9
const STEP = 0.01
const MINIMUM_TEXT_OPACITY = 0.64
const MAXIMUM_TEXT_OPACITY = 0.8
// Small text only needs 4.5, but glass that is just readable looks too bright over
// vivid backgrounds and competes with the text.
const MINIMUM_CONTRAST = 6.5

export type GlassLook = {
	/** The opacity of the glass's small text, which is white. */
	textOpacity: number
	tint: number
}

type Color = readonly [number, number, number]

/**
 * Keeps small text readable over the lightest part of a background, once the glass
 * has blurred it. The text brightens first, and the glass only darkens when that
 * is not enough, so it stays as clear as it can.
 */
export const getGlassLook = ({
	cellSize,
	height,
	pixels,
	width,
}: Readonly<{
	/** The size of each pixel on the page, in CSS pixels. */
	cellSize: number
	height: number
	/** What is behind the glass, as RGBA. */
	pixels: ArrayLike<number>
	width: number
}>): GlassLook => {
	const background = getLightestColor(
		blur({ height, pixels, sigma: GLASS_BLUR / cellSize, width }),
	)
	const isReadable = ({ textOpacity, tint }: GlassLook) =>
		getTextContrast({
			background: mix(background, GLASS_TINT_COLOR, tint),
			textOpacity,
		}) >= MINIMUM_CONTRAST
	const look = { textOpacity: MINIMUM_TEXT_OPACITY, tint: MINIMUM_TINT }
	while (look.textOpacity < MAXIMUM_TEXT_OPACITY && !isReadable(look)) {
		look.textOpacity = Math.min(look.textOpacity + STEP, MAXIMUM_TEXT_OPACITY)
	}
	while (look.tint < MAXIMUM_TINT && !isReadable(look)) {
		look.tint = Math.min(look.tint + STEP, MAXIMUM_TINT)
	}

	return look
}

type Blurrable = Readonly<{
	height: number
	pixels: ArrayLike<number>
	sigma: number
	width: number
}>

/** Blurs like the glass does, which only sees what is directly behind it. */
const blur = ({ height, pixels, sigma, width }: Blurrable): Float32Array => {
	const rows = blurRows({ height, pixels, sigma, width })
	const columns = blurRows({
		height: width,
		pixels: transpose({ height, pixels: rows, width }),
		sigma,
		width: height,
	})

	return transpose({ height: width, pixels: columns, width: height })
}

const blurRows = ({
	height,
	pixels,
	sigma,
	width,
}: Blurrable): Float32Array => {
	const blurred = new Float32Array(width * height * 4)
	const radius = Math.ceil(sigma * 2.5)
	const weights = Array.from({ length: radius * 2 + 1 }, (_, index) =>
		Math.exp(-((index - radius) ** 2) / (2 * sigma ** 2)),
	)
	const total = weights.reduce((sum, weight) => sum + weight, 0)

	for (let y = 0; y < height; y += 1) {
		for (let x = 0; x < width; x += 1) {
			for (const [index, weight] of weights.entries()) {
				const source = (y * width + mirror(x + index - radius, width)) * 4
				const target = (y * width + x) * 4
				for (let channel = 0; channel < 3; channel += 1) {
					blurred[target + channel] =
						(blurred[target + channel] ?? 0) +
						((pixels[source + channel] ?? 0) * weight) / total
				}
			}
		}
	}

	return blurred
}

/** Reflects a position back inside a row, as browsers do at the glass's edges. */
const mirror = (position: number, length: number): number => {
	const period = length * 2
	const wrapped = ((position % period) + period) % period
	return wrapped < length ? wrapped : period - 1 - wrapped
}

const transpose = ({
	height,
	pixels,
	width,
}: Readonly<{
	height: number
	pixels: Float32Array
	width: number
}>): Float32Array => {
	const transposed = new Float32Array(pixels.length)
	for (let y = 0; y < height; y += 1) {
		for (let x = 0; x < width; x += 1) {
			const source = (y * width + x) * 4
			transposed.set(pixels.subarray(source, source + 4), (x * height + y) * 4)
		}
	}

	return transposed
}

const getLightestColor = (pixels: Float32Array): Color => {
	let lightest: Color = [0, 0, 0]
	for (let index = 0; index < pixels.length; index += 4) {
		const color = saturate([
			pixels[index] ?? 0,
			pixels[index + 1] ?? 0,
			pixels[index + 2] ?? 0,
		])
		if (getLuminance(color) > getLuminance(lightest)) lightest = color
	}

	return lightest
}

/** The same sums as the CSS `saturate()` filter. */
const saturate = ([red, green, blue]: Color): Color => {
	const grey = 0.213 * red + 0.715 * green + 0.072 * blue
	const strengthen = (channel: number) =>
		Math.min(255, Math.max(0, grey + (channel - grey) * GLASS_SATURATION))

	return [strengthen(red), strengthen(green), strengthen(blue)]
}

const mix = (from: Color, to: Color, amount: number): Color => [
	from[0] + (to[0] - from[0]) * amount,
	from[1] + (to[1] - from[1]) * amount,
	from[2] + (to[2] - from[2]) * amount,
]

const getTextContrast = ({
	background,
	textOpacity,
}: Readonly<{ background: Color; textOpacity: number }>): number => {
	const text = mix(background, [255, 255, 255], textOpacity)
	return (getLuminance(text) + 0.05) / (getLuminance(background) + 0.05)
}

const getLuminance = ([red, green, blue]: Color): number =>
	0.2126 * toLinear(red) + 0.7152 * toLinear(green) + 0.0722 * toLinear(blue)

const toLinear = (channel: number): number => {
	const value = channel / 255
	return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}
