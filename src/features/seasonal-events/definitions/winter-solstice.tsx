import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { Hemisphere, SeasonalEventId } from '../core/types'

const WINTER_SOLSTICE_DATES_NORTHERN = new Set([
	'2026-12-21',
	'2027-12-22',
	'2028-12-21',
	'2029-12-21',
	'2030-12-21',
	'2031-12-22',
	'2032-12-21',
	'2033-12-21',
	'2034-12-21',
	'2035-12-22',
	'2036-12-21',
	'2037-12-21',
	'2038-12-21',
	'2039-12-22',
	'2040-12-21',
	'2041-12-21',
	'2042-12-21',
	'2043-12-22',
])

const WINTER_SOLSTICE_DATES_SOUTHERN = new Set([
	'2026-06-21',
	'2027-06-21',
	'2028-06-20',
	'2029-06-21',
	'2030-06-21',
	'2031-06-21',
	'2032-06-20',
	'2033-06-21',
	'2034-06-21',
	'2035-06-21',
	'2036-06-20',
	'2037-06-21',
	'2038-06-21',
	'2039-06-21',
	'2040-06-20',
	'2041-06-20',
	'2042-06-21',
	'2043-06-21',
])

const DETAILS = [
	msg`The winter solstice marks the shortest day and longest night of the year, and the turning point toward gradually longer daylight.`,
	msg`It signals the beginning of winter in the northern hemisphere and the start of summer in the southern hemisphere.`,
	msg`Across many cultures, traditions such as Yule and Saturnalia developed around this moment, gathering warmth, light, and community during the darkest part of the year in the regions where they first formed.`,
	msg`Monuments and ancient sites around the world are aligned to mark the solstice and the return of the Sun’s path.`,
	msg`The day after the solstice is only about a second longer — the shift is imperceptible at first, then gradually accelerates through January and February.`,
	msg`Newgrange, a 5,000-year-old passage tomb in Ireland, was built so precisely that sunlight floods its inner chamber for just seventeen minutes around the winter solstice each year.`,
]

export const winterSolsticeEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.WinterSolstice,
	isActive: isWinterSolstice,
	run: ({ hemisphere }) =>
		import('../events/season').then((module) =>
			module.launchSeasonScene({
				eventId: SeasonalEventId.WinterSolstice,
				season: hemisphere === Hemisphere.Southern ? 'rainy-winter' : 'winter',
			}),
		),
	southernTileAccent: {
		colors: ['#9aa9ab', '#5a6a6d', '#26323a', '#71879a', '#9aa9ab'],
	},
	tileAccent: {
		colors: ['#b9cbe2', '#4d6784', '#1d3150', '#8fa8c8', '#b9cbe2'],
	},
}

function isWinterSolstice({ date, hemisphere }: SeasonalEventContext) {
	const solsticeDates =
		hemisphere === Hemisphere.Southern
			? WINTER_SOLSTICE_DATES_SOUTHERN
			: WINTER_SOLSTICE_DATES_NORTHERN
	return solsticeDates.has(date.toString())
}
