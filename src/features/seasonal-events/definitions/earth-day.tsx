import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const EARTH_DAY_DATES = new Set([
	'2026-04-22',
	'2027-04-22',
	'2028-04-22',
	'2029-04-22',
	'2030-04-22',
	'2031-04-22',
	'2032-04-22',
	'2033-04-22',
	'2034-04-22',
	'2035-04-22',
	'2036-04-22',
	'2037-04-22',
	'2038-04-22',
	'2039-04-22',
	'2040-04-22',
	'2041-04-22',
	'2042-04-22',
	'2043-04-22',
])

const DETAILS = [
	msg`Earth Day invites a pause to notice the planet that sustains us, and to consider how we care for it.`,
	msg`It stands as both a celebration of the natural world and a call to responsible action.`,
	msg`The first Earth Day, held in 1970, grew out of environmental activism and nationwide teach-ins across the United States.`,
	msg`It has since become a global observance, often drawing attention to local ecosystems, conservation efforts, and environmental challenges.`,
	msg`Community cleanups, tree planting, and habitat restoration are among the most common activities.`,
	msg`Even small choices — repairing, reusing, conserving, or simply walking a familiar trail — reflect its underlying spirit.`,
	msg`The math is oddly encouraging — the trees planted on Earth Day since 1970 now number in the billions.`,
	msg`Most environmental gains start small and local: a restored wetland, a cleaner stretch of river, a species given just enough room to recover.`,
]

export const earthDayEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.EarthDay,
	isActive: isEarthDay,
	run: ({ location }) =>
		import('../events/earth-day').then((module) =>
			module.launchEarthDayScene({ location }),
		),
	tileAccent: {
		colors: ['#8fc3ff', '#2f6fe4', '#1f3a30', '#ffb765', '#8fc3ff'],
	},
}

function isEarthDay({ date }: SeasonalEventContext) {
	return EARTH_DAY_DATES.has(date.toString())
}
