import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const EVENT_HORIZON_DAY_DATES = new Set([
	'2026-04-10',
	'2027-04-10',
	'2028-04-10',
	'2029-04-10',
	'2030-04-10',
	'2031-04-10',
	'2032-04-10',
	'2033-04-10',
	'2034-04-10',
	'2035-04-10',
	'2036-04-10',
	'2037-04-10',
	'2038-04-10',
	'2039-04-10',
	'2040-04-10',
	'2041-04-10',
	'2042-04-10',
	'2043-04-10',
])

const DETAILS = [
	msg`Event Horizon Day highlights the first direct image of a black hole, captured in 2019 by the Event Horizon Telescope collaboration.`,
	msg`It represents a major milestone in astronomy, combining global cooperation, radio interferometry, and years of data processing.`,
	msg`The dark center is the event horizon silhouette, while the bright ring is light from superheated material in the accretion flow around it.`,
	msg`Because gravity bends light paths, parts of the disk appear warped and wrapped above and below the black hole.`,
	msg`This observation gave direct visual evidence of extreme spacetime curvature near a supermassive black hole and strongly matched the predictions of general relativity.`,
	msg`It also opened a new era of black-hole imaging, with continued work on sharper reconstructions and time-varying dynamics.`,
	msg`The original image was not a conventional photograph. It was computed from synchronized radio data recorded by observatories around Earth.`,
	msg`The target was M87*, a black hole with a mass of billions of Suns, located about 55 million light-years away.`,
]

export const blackHoleEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.EventHorizonDay,
	isActive: isEventHorizonDay,
	run: () =>
		import('../events/black-hole').then((module) =>
			module.launchBlackHoleScene(),
		),
	tileAccent: {
		colors: ['#fff1d6', '#d9a566', '#6b4023', '#15100d', '#fff1d6'],
	},
}

function isEventHorizonDay({ date }: SeasonalEventContext) {
	return EVENT_HORIZON_DAY_DATES.has(date.toString())
}
