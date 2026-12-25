import type { DailyArtId } from './daily-art'

import { DAILY_ART_IDS, getSeededRandom, MIDDLE_VIVIDNESS } from './daily-art'

export type DailyArtRecipe = {
	/** Dark to light, as linear RGB: two for the ground, two for the light. */
	colors: readonly [Color, Color, Color, Color]
	/**
	 * Eight numbers from 0 to 1 that decide the composition. The last one always
	 * moves far from the day before, for choices that should not repeat.
	 */
	seeds: readonly number[]
}

type Color = readonly [number, number, number]
type Palette = readonly [Color, Color, Color, Color]

const GOLDEN_RATIO_STEP = 0.618_034
const HUE_VARIATION_DEGREES = 10
// Vivid grounds lean towards violet, which suits every palette's ground.
const JEWEL_HUE = 290
const JEWEL_SPLIT_DEGREES = 24
const CORAL_HUE = 46
const AQUA_HUE = 210

// The colours of grand hotels, opera houses, and old libraries: a deep, rich
// ground with one contrasting light. Each colour is OKLCH lightness, chroma, and
// hue.
const PALETTES: readonly Palette[] = [
	// Midnight and gold
	[
		[0.33, 0.085, 266],
		[0.48, 0.115, 262],
		[0.82, 0.095, 66],
		[0.94, 0.065, 82],
	],
	// Oxblood and brass
	[
		[0.31, 0.088, 20],
		[0.44, 0.128, 22],
		[0.81, 0.096, 63],
		[0.94, 0.065, 80],
	],
	// Emerald and champagne
	[
		[0.32, 0.07, 166],
		[0.47, 0.096, 164],
		[0.85, 0.082, 69],
		[0.95, 0.055, 86],
	],
	// Black marble and gold
	[
		[0.3, 0.014, 275],
		[0.42, 0.02, 275],
		[0.8, 0.101, 65],
		[0.94, 0.07, 80],
	],
	// Aubergine and apricot
	[
		[0.32, 0.088, 326],
		[0.46, 0.12, 324],
		[0.8, 0.099, 54],
		[0.93, 0.06, 70],
	],
	// Peacock and copper
	[
		[0.34, 0.07, 212],
		[0.49, 0.094, 210],
		[0.75, 0.112, 46],
		[0.92, 0.07, 64],
	],
	// Indigo and rose gold
	[
		[0.34, 0.092, 280],
		[0.49, 0.125, 277],
		[0.79, 0.09, 32],
		[0.93, 0.055, 52],
	],
	// Burgundy and peach
	[
		[0.31, 0.09, 8],
		[0.44, 0.13, 10],
		[0.8, 0.09, 42],
		[0.94, 0.055, 62],
	],
	// Teal and old gold
	[
		[0.33, 0.068, 194],
		[0.48, 0.09, 194],
		[0.82, 0.095, 65],
		[0.94, 0.065, 80],
	],
	// Sapphire and ice
	[
		[0.34, 0.1, 262],
		[0.5, 0.145, 259],
		[0.84, 0.069, 228],
		[0.96, 0.035, 224],
	],
	// Lapis and amber
	[
		[0.34, 0.11, 268],
		[0.49, 0.15, 265],
		[0.78, 0.107, 58],
		[0.93, 0.07, 72],
	],
	// Amethyst and gold
	[
		[0.34, 0.1, 300],
		[0.49, 0.135, 298],
		[0.83, 0.086, 60],
		[0.94, 0.06, 80],
	],
]

/** Everything that makes one day's picture different from the next. */
export const getDailyArtRecipe = ({
	day,
	id,
	vividness,
}: Readonly<{
	day: number
	id: DailyArtId
	vividness: number
}>): DailyArtRecipe => {
	const styleIndex = DAILY_ART_IDS.indexOf(id)
	const getRandom = (index: number) =>
		getSeededRandom(day * 31 + styleIndex * 977 + index * 7919)
	// Stepping by five visits every palette before repeating one.
	const paletteIndex = Math.abs(day * 5 + styleIndex * 7) % PALETTES.length
	const hueShift = (getRandom(20) - 0.5) * HUE_VARIATION_DEGREES
	const [deep, ground, light, highlight] = getPaletteMood({
		palette: PALETTES[paletteIndex],
		vividness,
	})
	const toColor = ([lightness, chroma, hue]: Color) =>
		oklchToLinearRgb([lightness, chroma, hue + hueShift])
	return {
		colors: [
			toColor(deep),
			toColor(ground),
			toColor(light),
			toColor(highlight),
		],
		seeds: [
			...Array.from({ length: 7 }, (_, index) => getRandom(index)),
			getEvenStep(day * GOLDEN_RATIO_STEP + styleIndex * 0.37),
		],
	}
}

/**
 * Changes how many hues the palette holds, not just their strength. Muted pulls
 * the contrasting light into the ground's own hue, like one colour seen through
 * mist. Vivid splits both, so the ground gains a second jewel tone and the light
 * runs from coral to gold.
 */
const getPaletteMood = ({
	palette,
	vividness,
}: Readonly<{ palette: Palette; vividness: number }>): Palette => {
	const mood = vividness / MIDDLE_VIVIDNESS - 1
	if (mood === 0) return palette
	const [deep, ground, light, highlight] = palette
	const isWarm = light[2] < 180
	if (mood < 0) {
		const amount = -mood
		const toMist = ([lightness, chroma, hue]: Color, tint: number): Color =>
			mixOklch({
				amount,
				// By way of rose, because gold on its own fades to khaki.
				from: [lightness, chroma, isWarm ? hue - amount * 26 : hue],
				to: [lightness - amount * 0.07, tint, ground[2]],
			})
		const toDusk = ([lightness, chroma, hue]: Color): Color => [
			lightness,
			chroma * (1 - amount * 0.45),
			hue,
		]
		return [
			toDusk(deep),
			toDusk(ground),
			toMist(light, Math.min(ground[1] * 0.4, 0.045)),
			toMist(highlight, Math.min(ground[1] * 0.2, 0.025)),
		]
	}
	return [
		[deep[0], deep[1] * (1 + mood * 0.25) + mood * 0.012, deep[2]],
		[
			ground[0] + mood * 0.03,
			ground[1] * (1 + mood * 0.25) + mood * 0.015,
			ground[2] +
				mood *
					clamp({
						limit: JEWEL_SPLIT_DEGREES,
						value: getHueDistance(ground[2], JEWEL_HUE) * 0.6,
					}),
		],
		[
			light[0] + mood * 0.01,
			light[1] + mood * 0.045,
			light[2] +
				mood *
					clamp({
						limit: 18,
						value: (isWarm ? CORAL_HUE : AQUA_HUE) - light[2],
					}),
		],
		[
			highlight[0] + mood * 0.01,
			highlight[1] + mood * 0.03,
			highlight[2] + mood * 6,
		],
	]
}

/** Mixes through neutral, so gold reaches blue by way of pearl, not green. */
const mixOklch = ({
	amount,
	from,
	to,
}: Readonly<{ amount: number; from: Color; to: Color }>): Color => {
	const mix = (start: number, end: number) => start + (end - start) * amount
	const [fromAngle, toAngle] = [from[2], to[2]].map(toRadians)
	const a = mix(from[1] * Math.cos(fromAngle), to[1] * Math.cos(toAngle))
	const b = mix(from[1] * Math.sin(fromAngle), to[1] * Math.sin(toAngle))
	return [
		mix(from[0], to[0]),
		Math.hypot(a, b),
		(Math.atan2(b, a) * 180) / Math.PI,
	]
}

/** The shorter way round the colour wheel, from -180 to 180 degrees. */
const getHueDistance = (from: number, to: number) =>
	((((to - from) % 360) + 540) % 360) - 180

const clamp = ({ limit, value }: Readonly<{ limit: number; value: number }>) =>
	Math.max(-limit, Math.min(limit, value))

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

const getEvenStep = (value: number) => value - Math.floor(value)

function oklchToLinearRgb([lightness, chroma, hue]: Color): Color {
	const angle = toRadians(hue)
	const a = chroma * Math.cos(angle)
	const b = chroma * Math.sin(angle)
	const long = (lightness + 0.396_337_777_4 * a + 0.215_803_757_3 * b) ** 3
	const medium = (lightness - 0.105_561_345_8 * a - 0.063_854_172_8 * b) ** 3
	const short = (lightness - 0.089_484_177_5 * a - 1.291_485_548 * b) ** 3
	return [
		Math.max(
			0,
			4.076_741_662_1 * long -
				3.307_711_591_3 * medium +
				0.230_969_929_2 * short,
		),
		Math.max(
			0,
			-1.268_438_004_6 * long +
				2.609_757_401_1 * medium -
				0.341_319_396_5 * short,
		),
		Math.max(
			0,
			-0.004_196_086_3 * long -
				0.703_418_614_7 * medium +
				1.707_614_701 * short,
		),
	]
}
