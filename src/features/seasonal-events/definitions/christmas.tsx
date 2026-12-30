import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const CHRISTMAS_MONTH = 12

const CHRISTMAS_DAY = 25

const DETAILS = [
	msg`Christmas Day marks the celebration of the birth of Jesus, and for many people it has also become a broader season of generosity, reflection, and togetherness.`,
	msg`It is observed around the world in both deeply religious and entirely secular ways, often blending the two.`,
	msg`The holiday we recognise today grew from early Christian tradition, layered over much older European midwinter customs tied to light, renewal, and community.`,
	msg`Across centuries and cultures, distinctive local practices emerged — from midnight services and carolling to bustling festive markets and public celebrations.`,
	msg`Evergreens, candles, bells, and stars echo a shared theme drawn from those early traditions: light enduring through the darkest part of the year in the cultures where the holiday first formed.`,
	msg`Decorated trees, stockings, gift-giving, and shared meals now connect people across many climates and continents in a sense of home and continuity.`,
	msg`The tradition of a decorated Christmas tree only became widespread in the English-speaking world after an 1848 illustration of Queen Victoria and Prince Albert’s tree was published — and went viral, by Victorian standards.`,
	msg`Today, an estimated 350 million real Christmas trees are grown across Europe alone, most of them farmed specifically for the season.`,
]

export const christmasEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.ChristmasDay,
	isActive: isChristmasDay,
	run: ({ hemisphere }) =>
		import('../events/christmas').then((module) =>
			module.launchChristmasScene({ hemisphere }),
		),
	southernTileAccent: {
		colors: ['#ffd27a', '#e08a58', '#4b3553', '#6fd0b4', '#ffd27a'],
	},
	tileAccent: {
		colors: ['#ffcf83', '#52688c', '#182540', '#dce8f8', '#ffcf83'],
	},
}

function isChristmasDay({ date }: SeasonalEventContext) {
	return date.month === CHRISTMAS_MONTH && date.day === CHRISTMAS_DAY
}
