import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const NEW_YEARS_EVE_MONTH = 12

const NEW_YEARS_EVE_DAY = 31

const DETAILS = [
	msg`New Year’s Eve is the last evening of the calendar year, spent waiting for midnight with friends, family, or a good view of the sky.`,
	msg`Bells, bonfires, and fireworks have long marked the turn of the year. In many traditions, the noise was meant to chase away bad luck before the new year began.`,
	msg`In Spain, people eat twelve grapes at midnight, one for each chime of the clock. In Japan, temple bells ring 108 times.`,
	msg`Midnight reaches Kiribati’s Line Islands first. American Samoa waits another 25 hours.`,
]

export const newYearsEveEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.NewYearsEve,
	isActive: isNewYearsEve,
	run: ({ location }) =>
		import('../events/new-year-bay').then((module) =>
			module.launchNewYearBay({
				event: SeasonalEventId.NewYearsEve,
				location,
			}),
		),
	tileAccent: {
		colors: ['#ffd08a', '#dd8558', '#684a63', '#9cc9ff', '#ffd08a'],
	},
}

function isNewYearsEve({ date }: SeasonalEventContext) {
	return date.month === NEW_YEARS_EVE_MONTH && date.day === NEW_YEARS_EVE_DAY
}
