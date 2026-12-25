export type Season = 'autumn' | 'rainy-winter' | 'spring' | 'summer' | 'winter'

export type SeasonLook = {
	/** Four colors from the top of the stage to the bottom. */
	backdrop: readonly [string, string, string, string]
	bark: string
	/**
	 * For seasons without leaves. A bare branch further back has to be paler
	 * than the sky, or it looks like a shadow of the near one.
	 */
	distantBark?: string
	/** The leaves or blossom on the blurred branch further back. */
	distantFoliage?: { chance: number; color: string }
	/** Light on the haze, and behind the branch. */
	glow: string
	/** How strongly that light shows on the sky. */
	glowAlpha?: number
	/** How far it spreads, as a fraction of the stage width. */
	glowReach?: number
	/** Light that lingers along the bottom of the sky. */
	horizon?: string
	/** Light along the edges of the bark. */
	rim: string
}

export const SEASON_LOOKS: Readonly<Record<Season, SeasonLook>> = {
	autumn: {
		backdrop: ['#0f1016', '#17151b', '#221a1b', '#2b1e1a'],
		bark: '#0c0b0f',
		distantFoliage: { chance: 0.1, color: '#6d3e22' },
		glow: '#a85f34',
		rim: '#8d6248',
	},
	'rainy-winter': {
		backdrop: ['#0c0f14', '#11161c', '#182027', '#1c262d'],
		bark: '#07090c',
		distantBark: '#36444f',
		glow: '#728a9b',
		glowAlpha: 0.38,
		glowReach: 0.58,
		rim: '#71879a',
	},
	spring: {
		backdrop: ['#0f111a', '#161623', '#201a2a', '#2a1f2f'],
		bark: '#0c0a10',
		distantFoliage: { chance: 0.1, color: '#7c5162' },
		glow: '#a0667c',
		rim: '#866476',
	},
	summer: {
		backdrop: ['#0c121d', '#141c29', '#24252d', '#3a2f2b'],
		bark: '#08090c',
		distantFoliage: { chance: 0.2, color: '#1f2f2e' },
		glow: '#a87c48',
		horizon: '#d08a42',
		rim: '#94774c',
	},
	winter: {
		backdrop: ['#0b0f17', '#101723', '#16202f', '#1c293a'],
		bark: '#080a10',
		distantBark: '#26344a',
		glow: '#6a86aa',
		rim: '#6f88a8',
	},
}
