import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const NEW_YEARS_MONTH = 1

const NEW_YEARS_DAY = 1

const DETAILS = [
	msg`New Year’s Day serves as the calendar’s reset, marked by the first sunrise of the year and a shared moment of looking forward.`,
	msg`Although many cultures follow different calendars and celebrate the new year at other times, January 1 remains a widely recognised global marker.`,
	msg`The month of January is named after Janus, the Roman god of doorways and beginnings, traditionally depicted as facing both the past and the future.`,
	msg`Over centuries of calendar reform, January 1 gradually became established as the start of the year for much of the world.`,
	msg`The new year doesn't arrive all at once — it rolls across the planet over the course of a full day, time zone by time zone.`,
	msg`At each boundary, fireworks go up, bells ring, and strangers count down together. The same moment of anticipation, repeated twenty-four times.`,
]

export const newYearsEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.NewYearsDay,
	isActive: isNewYearsDay,
	run: ({ location }) =>
		import('../events/new-year-bay').then((module) =>
			module.launchNewYearBay({
				event: SeasonalEventId.NewYearsDay,
				location,
			}),
		),
	tileAccent: {
		colors: ['#ffd08a', '#dd8558', '#684a63', '#9cc9ff', '#ffd08a'],
	},
}

function isNewYearsDay({ date }: SeasonalEventContext) {
	return date.month === NEW_YEARS_MONTH && date.day === NEW_YEARS_DAY
}
