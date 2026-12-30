import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

// The evening the first candle is lit, which is the day before 25 Kislev.
const HANUKKAH_START_DATES = new Set([
	'2026-12-04',
	'2027-12-24',
	'2028-12-12',
	'2029-12-01',
	'2030-12-20',
	'2031-12-09',
	'2032-11-27',
	'2033-12-16',
	'2034-12-06',
	'2035-12-25',
	'2036-12-13',
	'2037-12-02',
	'2038-12-21',
	'2039-12-11',
	'2040-11-29',
	'2041-12-17',
	'2042-12-07',
	'2043-12-26',
])

const DETAILS = [
	msg`Hanukkah is a Jewish festival of lights, observed over eight nights.`,
	msg`Each evening, another candle is added to the menorah, gradually building the display of light.`,
	msg`The festival commemorates the rededication of the Second Temple in Jerusalem.`,
	msg`According to tradition, a small supply of oil, meant for one day, lasted eight.`,
	msg`Families gather to light the menorah, sing songs, and play games such as dreidel.`,
	msg`Foods fried in oil, including latkes and sufganiyot, reflect the central symbol of the story.`,
	msg`The menorah is placed in a window or doorway so the light faces outward — the tradition is specifically about making the flames visible to passersby.`,
	msg`Dreidel, often dismissed as a children's game, was historically used as a cover for Torah study during periods when it was outlawed. Each Hebrew letter on its sides forms an acronym: "A great miracle happened there."`,
]

export const hanukkahEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.Hanukkah,
	isActive: isHanukkah,
	run: () =>
		import('../events/hanukkah').then((module) => module.launchHanukkahGlow()),
	tileAccent: {
		colors: ['#e0f2fe', '#60a5fa', '#fbbf24', '#fde68a', '#e0f2fe'],
	},
}

function isHanukkah({ date }: SeasonalEventContext) {
	return HANUKKAH_START_DATES.has(date.toString())
}
