import type { ColorStop } from '../scene-kit/drawing'

export type Season = 'autumn' | 'rainy-winter' | 'spring' | 'summer' | 'winter'

export type SeasonLook = {
	/** The trunk and its shaded side. */
	bark: string
	/** The lit side of the bark, and of the swing. */
	barkRim: string
	/** Leaves or petals already lying under the tree. */
	fallenLeaves: null | { count: number; maxSize: number; spread: number }
	/** How many leaves are in the air, or resting, at once. */
	fallingLeafCount: number
	/** The far and near hills. */
	farHills: readonly [far: string, near: string]
	/** Null where snow covers it. */
	grass: null | {
		blade: string
		height: number
		seedHeadChance: number
		/** How much of the sun's color the tips take. */
		warmth: number
	}
	/** From the crest of the hill down to the bottom of the stage. */
	ground: readonly [crest: string, foot: string]
	hasLantern: boolean
	hasSnow: boolean
	/** Null for a bare tree. Colors run from shade to light. */
	leaves: null | {
		colors: readonly [string, string, string, string]
		count: number
	}
	/** Points towards the light. */
	light: readonly [x: number, y: number]
	/** How thickly mist lies between the hills, from 0 to 1. */
	mist: number
	sky: readonly [ColorStop, ColorStop, ColorStop, ColorStop]
	starAlpha: number
	/** Position is a fraction of the stage. */
	sun: { alpha: number; color: string; x: number; y: number }
	woods: 'broadleaf' | 'gums' | 'snowy'
}

export const SEASON_LOOKS: Record<Season, SeasonLook> = {
	autumn: {
		bark: '#17110f',
		barkRim: '#a8653c',
		fallenLeaves: { count: 2600, maxSize: 1.5, spread: 180 },
		fallingLeafCount: 26,
		farHills: ['#7a5046', '#453338'],
		grass: {
			blade: '#6d4a30',
			height: 0.9,
			seedHeadChance: 0.05,
			warmth: 0.35,
		},
		ground: ['#40302a', '#15110f'],
		hasLantern: false,
		hasSnow: false,
		leaves: {
			colors: ['#4b2019', '#a4461d', '#e58732', '#ffcb74'],
			count: 14_000,
		},
		light: [-0.6, -0.65],
		mist: 0.2,
		sky: [
			[0, '#19181f'],
			[0.42, '#322a35'],
			[0.66, '#704a45'],
			[0.86, '#cf8854'],
		],
		starAlpha: 0,
		sun: { alpha: 0.55, color: '#ff9f55', x: 0.3, y: 0.92 },
		woods: 'broadleaf',
	},
	'rainy-winter': {
		bark: '#0b0e14',
		barkRim: '#7f93a6',
		fallenLeaves: null,
		fallingLeafCount: 0,
		farHills: ['#435565', '#2a3947'],
		grass: { blade: '#4d6068', height: 0.95, seedHeadChance: 0, warmth: 0.18 },
		ground: ['#25323a', '#0a0e14'],
		hasLantern: true,
		hasSnow: false,
		leaves: null,
		light: [-0.7, -0.7],
		mist: 0.5,
		sky: [
			[0, '#0d121c'],
			[0.42, '#1a2533'],
			[0.68, '#34485a'],
			[0.86, '#7b8790'],
		],
		starAlpha: 0,
		sun: { alpha: 0.2, color: '#e0a57c', x: 0.24, y: 0.9 },
		woods: 'gums',
	},
	spring: {
		bark: '#1c161f',
		barkRim: '#a87786',
		fallenLeaves: { count: 900, maxSize: 0.9, spread: 190 },
		fallingLeafCount: 34,
		farHills: ['#6a5570', '#3d3a52'],
		grass: { blade: '#4c6055', height: 0.9, seedHeadChance: 0, warmth: 0.35 },
		ground: ['#2c3438', '#12181b'],
		hasLantern: false,
		hasSnow: false,
		leaves: {
			colors: ['#543a54', '#a96c88', '#f3bfcb', '#ffe9e6'],
			count: 17_000,
		},
		light: [-0.8, -0.5],
		mist: 0.2,
		sky: [
			[0, '#141927'],
			[0.42, '#272c47'],
			[0.66, '#5e4a6b'],
			[0.86, '#c4858c'],
		],
		starAlpha: 0.5,
		sun: { alpha: 0.36, color: '#f29a96', x: 0.14, y: 0.92 },
		woods: 'broadleaf',
	},
	summer: {
		bark: '#120f14',
		barkRim: '#c98d55',
		fallenLeaves: null,
		fallingLeafCount: 0,
		farHills: ['#75627a', '#3a4458'],
		grass: {
			blade: '#6a6b45',
			height: 1.15,
			seedHeadChance: 0.05,
			warmth: 0.35,
		},
		ground: ['#2a3228', '#0d1212'],
		hasLantern: false,
		hasSnow: false,
		leaves: {
			colors: ['#0e1d1c', '#1f3a30', '#5b6b3e', '#d3b465'],
			count: 21_000,
		},
		light: [-0.95, -0.15],
		mist: 0.2,
		sky: [
			[0, '#141d33'],
			[0.42, '#26385a'],
			[0.68, '#6d6576'],
			[0.86, '#e9a067'],
		],
		starAlpha: 0.12,
		sun: { alpha: 0.95, color: '#ffb867', x: 0.2, y: 0.83 },
		woods: 'broadleaf',
	},
	winter: {
		bark: '#0c0f17',
		barkRim: '#b9cbe2',
		fallenLeaves: null,
		fallingLeafCount: 0,
		farHills: ['#4a6180', '#2c3f5c'],
		grass: null,
		ground: ['#7f95b3', '#2a3a55'],
		hasLantern: true,
		hasSnow: true,
		leaves: null,
		light: [-0.3, -0.95],
		mist: 0.2,
		sky: [
			[0, '#090d19'],
			[0.42, '#0f1a30'],
			[0.68, '#1d3150'],
			[0.86, '#4d6784'],
		],
		starAlpha: 0,
		sun: { alpha: 0.24, color: '#ff9a6a', x: 0.08, y: 0.9 },
		woods: 'snowy',
	},
}
