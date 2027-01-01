import type { SceneStage } from '../scene-kit/scene'

import { SeasonalEventId } from '../core/types'

export type Constellation = {
	/** Stage units per degree of sky, on this stage. */
	degreeSize: number
	/** The point that the meteors seem to come from. */
	radiant: { x: number; y: number }
	stars: ConstellationStar[]
}

export type ConstellationStar = {
	color: string
	size: number
	x: number
	y: number
}

export type MeteorShower = {
	color: string
	/** Stage units per degree of sky, on a reference-sized stage. */
	degreeSize: number
	/** Stretches every meteor, for showers that graze the atmosphere. */
	lengthScale?: number
	radiant: SkyPosition
	/** Meteors per hour at the peak, under a perfect sky. */
	rate: number
	/** Scatters the stars around the constellation. */
	seed: number
	/** Kilometers per second. */
	speed: number
	stars: readonly CatalogStar[]
	/** How long bright meteors leave a glowing train, if they do. */
	train?: { color: string; strength: number }
}

export type MeteorShowerId =
	| SeasonalEventId.EtaAquariids
	| SeasonalEventId.Geminids
	| SeasonalEventId.Leonids
	| SeasonalEventId.Lyrids
	| SeasonalEventId.Orionids
	| SeasonalEventId.Perseids
	| SeasonalEventId.Quadrantids

/** Right ascension in hours, and declination in degrees. */
export type SkyPosition = readonly [hours: number, degrees: number]

type CatalogStar = readonly [
	hours: number,
	degrees: number,
	size: number,
	color?: string,
]

// The stars' own colors, which their temperatures decide.
const DEFAULT_STAR_COLOR = '#e9efff'
const BLUE = '#cbdcff'
const YELLOW = '#fff0d6'
const ORANGE = '#ffdcb4'
const RED = '#ffc59a'
const BLUE_TRAIN = '#a9c8ff'
const GREEN_TRAIN = '#7fe0b8'

/** Each shower, with the constellation that its radiant sits in or near. */
export const METEOR_SHOWERS: Readonly<Record<MeteorShowerId, MeteorShower>> = {
	[SeasonalEventId.EtaAquariids]: {
		color: '#cfe9ff',
		degreeSize: 8,
		lengthScale: 1.7,
		radiant: [22.53, -1],
		rate: 50,
		seed: 11,
		speed: 66,
		stars: [
			[20.795, -9.5, 1.6],
			[21.526, -5.57, 2.2, YELLOW],
			[22.096, -0.32, 2.2, YELLOW],
			[22.361, -1.39, 1.7],
			[22.48, -0.02, 1.8],
			[22.589, -0.12, 1.6],
			[22.421, 1.38, 1.4],
			[22.281, -7.78, 1.6],
			[22.877, -7.58, 1.7, RED],
			[22.911, -15.82, 1.8],
		],
	},
	[SeasonalEventId.Geminids]: {
		color: '#fff0c4',
		degreeSize: 8.8,
		radiant: [7.47, 33],
		rate: 150,
		seed: 23,
		speed: 35,
		stars: [
			[7.577, 31.89, 2.6],
			[7.755, 28.03, 2.8, ORANGE],
			[6.732, 25.13, 1.8, YELLOW],
			[6.383, 22.51, 1.8, RED],
			[6.248, 22.51, 1.6, RED],
			[6.629, 16.4, 2.1],
			[7.335, 21.98, 1.7],
			[7.068, 20.57, 1.6],
			[7.186, 30.25, 1.5],
			[6.755, 12.9, 1.6],
			[6.88, 33.96, 1.5],
		],
	},
	[SeasonalEventId.Leonids]: {
		color: '#c4f0e6',
		degreeSize: 7.6,
		radiant: [10.13, 22],
		rate: 15,
		seed: 37,
		speed: 71,
		stars: [
			[10.139, 11.97, 2.6, BLUE],
			[10.122, 16.76, 1.7],
			[10.333, 19.84, 2.2, ORANGE],
			[10.278, 23.42, 1.7],
			[9.879, 26.01, 1.6, ORANGE],
			[9.764, 23.77, 1.8, YELLOW],
			[11.235, 20.52, 1.9],
			[11.237, 15.43, 1.7],
			[11.818, 14.57, 2.2],
		],
		train: { color: GREEN_TRAIN, strength: 1.6 },
	},
	[SeasonalEventId.Lyrids]: {
		color: '#d5e2ff',
		degreeSize: 13,
		radiant: [18.07, 34],
		rate: 18,
		seed: 41,
		speed: 49,
		stars: [
			[18.615, 38.78, 3.4, BLUE],
			[18.739, 39.67, 1.5],
			[18.746, 37.61, 1.6],
			[18.908, 36.9, 1.6, RED],
			[18.982, 32.69, 2, BLUE],
			[18.835, 33.36, 1.9, BLUE],
		],
	},
	[SeasonalEventId.Orionids]: {
		color: '#d3e4ff',
		degreeSize: 7.4,
		radiant: [6.33, 16],
		rate: 20,
		seed: 58,
		speed: 66,
		stars: [
			[5.919, 7.41, 2.7, RED],
			[5.242, -8.2, 2.9, BLUE],
			[5.419, 6.35, 2.2, BLUE],
			[5.533, -0.3, 2, BLUE],
			[5.604, -1.2, 2.1, BLUE],
			[5.679, -1.94, 2, BLUE],
			[5.796, -9.67, 1.9, BLUE],
			[5.585, 9.93, 1.5, BLUE],
			[6.04, 9.65, 1.3],
			[6.199, 14.21, 1.3],
			[5.906, 20.28, 1.2],
		],
		train: { color: BLUE_TRAIN, strength: 1 },
	},
	[SeasonalEventId.Perseids]: {
		color: '#cfe0ff',
		degreeSize: 8.6,
		radiant: [3.2, 58],
		rate: 100,
		seed: 66,
		speed: 59,
		stars: [
			[3.405, 49.86, 2.5, YELLOW],
			[3.136, 40.96, 2.2, BLUE],
			[3.902, 31.88, 1.9, BLUE],
			[3.964, 40.01, 1.9, BLUE],
			[3.715, 47.79, 1.8, BLUE],
			[3.08, 53.51, 1.8, YELLOW],
			[2.845, 55.9, 1.6, ORANGE],
			[3.983, 35.79, 1.5, BLUE],
			[3.086, 38.84, 1.5, RED],
			[3.158, 44.86, 1.5, ORANGE],
		],
		train: { color: BLUE_TRAIN, strength: 1 },
	},
	[SeasonalEventId.Quadrantids]: {
		color: '#bcd4ff',
		degreeSize: 8.2,
		radiant: [15.33, 49],
		rate: 110,
		seed: 79,
		speed: 41,
		stars: [
			[14.261, 19.18, 3, ORANGE],
			[14.75, 27.07, 2.1, ORANGE],
			[15.258, 33.31, 1.7, YELLOW],
			[15.032, 40.39, 1.7, YELLOW],
			[14.535, 38.31, 1.8],
			[14.531, 30.37, 1.6, ORANGE],
			[13.911, 18.4, 1.9, YELLOW],
			[14.686, 13.73, 1.5],
		],
	},
}

/** Places the shower's constellation in the open sky above the forecast. */
export function placeConstellation({
	shower,
	stage,
}: {
	shower: MeteorShower
	stage: SceneStage
}): Constellation {
	const { height, isCompact, width } = stage
	const [radiantHours, radiantDegrees] = shower.radiant
	const radiantX = width * (isCompact ? 0.6 : 0.7)
	const radiantY = height * (isCompact ? 0.07 : 0.17)
	const scale = shower.degreeSize * (isCompact ? 0.6 : stage.unit)
	const stars = shower.stars.map(
		([hours, degrees, size, color = DEFAULT_STAR_COLOR]) => ({
			color,
			size,
			x:
				radiantX -
				(hours - radiantHours) *
					15 *
					Math.cos((degrees * Math.PI) / 180) *
					scale,
			y: radiantY - (degrees - radiantDegrees) * scale,
		}),
	)

	const lowest = Math.max(...stars.map((star) => star.y))
	const highest = Math.min(...stars.map((star) => star.y))
	const limit = height * (isCompact ? 0.13 : 0.36)
	const shift = lowest > limit ? Math.max(limit - lowest, 20 - highest) : 0
	return {
		degreeSize: scale,
		radiant: { x: radiantX, y: radiantY + shift },
		stars: stars.map((star) => ({ ...star, y: star.y + shift })),
	}
}
