import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { Hemisphere, SeasonalEventId } from '../core/types'

const SPRING_EQUINOX_DATES_NORTHERN = new Set([
	'2026-03-20',
	'2027-03-20',
	'2028-03-20',
	'2029-03-20',
	'2030-03-20',
	'2031-03-20',
	'2032-03-20',
	'2033-03-20',
	'2034-03-20',
	'2035-03-20',
	'2036-03-20',
	'2037-03-20',
	'2038-03-20',
	'2039-03-20',
	'2040-03-20',
	'2041-03-20',
	'2042-03-20',
	'2043-03-20',
])

const SPRING_EQUINOX_DATES_SOUTHERN = new Set([
	'2026-09-23',
	'2027-09-23',
	'2028-09-22',
	'2029-09-22',
	'2030-09-22',
	'2031-09-23',
	'2032-09-22',
	'2033-09-22',
	'2034-09-22',
	'2035-09-23',
	'2036-09-22',
	'2037-09-22',
	'2038-09-22',
	'2039-09-23',
	'2040-09-22',
	'2041-09-22',
	'2042-09-22',
	'2043-09-23',
])

const DETAILS = [
	msg`The spring equinox marks the moment when day and night stand in near-perfect balance.`,
	msg`Ancient observatories carefully tracked this turning point of the year to guide planting cycles, calendars, and seasonal festivals.`,
	msg`Traditions such as Nowruz continue to celebrate themes of renewal on or around the equinox.`,
	msg`From this point, each day gains a few minutes of light — a shift that's barely noticeable day to day, but adds up to hours within weeks.`,
	msg`The old tradition of balancing an egg on its end at the equinox is a myth (you can do it any day of the year), but people keep trying anyway. It's become its own kind of ritual.`,
]

export const springEquinoxEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.SpringEquinox,
	isActive: isSpringEquinox,
	run: () =>
		import('../events/season').then((module) =>
			module.launchSeasonScene({
				eventId: SeasonalEventId.SpringEquinox,
				season: 'spring',
			}),
		),
	tileAccent: {
		colors: ['#f3bfcb', '#c4858c', '#5e4a6b', '#ffe9e6', '#f3bfcb'],
	},
}

function isSpringEquinox({ date, hemisphere }: SeasonalEventContext) {
	const equinoxDates =
		hemisphere === Hemisphere.Southern
			? SPRING_EQUINOX_DATES_SOUTHERN
			: SPRING_EQUINOX_DATES_NORTHERN
	return equinoxDates.has(date.toString())
}
