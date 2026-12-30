import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const PERSEIDS_PEAK_DATES = new Set([
	'2026-08-13',
	'2027-08-12',
	'2027-08-13',
	'2028-08-12',
	'2028-08-13',
	'2029-08-12',
	'2029-08-13',
	'2030-08-12',
	'2030-08-13',
	'2031-08-12',
	'2031-08-13',
	'2032-08-12',
	'2032-08-13',
	'2033-08-12',
	'2033-08-13',
	'2034-08-12',
	'2034-08-13',
	'2035-08-12',
	'2035-08-13',
	'2036-08-12',
	'2036-08-13',
	'2037-08-12',
	'2037-08-13',
	'2038-08-12',
	'2038-08-13',
	'2039-08-12',
	'2039-08-13',
	'2040-08-12',
	'2040-08-13',
	'2041-08-12',
	'2041-08-13',
	'2042-08-12',
	'2042-08-13',
	'2043-08-12',
	'2043-08-13',
])

const DETAILS = [
	msg`The Perseids are a bright annual meteor shower formed from debris left by Comet Swift–Tuttle.`,
	msg`Their radiant lies in the constellation Perseus. The shower is best placed in the northern hemisphere, with visibility decreasing farther south.`,
	msg`The Perseids are sometimes known as the Tears of Saint Lawrence, as their peak often falls near the feast day of Saint Lawrence in mid-August.`,
	msg`Historical records of the Perseids extend back nearly two thousand years, making them one of the longest observed meteor showers.`,
	msg`Allow your eyes about twenty minutes to adjust, turn away from city lights, and let the wide sky do the work.`,
	msg`A comfortable chair or blanket is more useful than a telescope, as meteors can appear anywhere overhead.`,
	msg`Perseid meteors enter the atmosphere at roughly 60 km/s — fast enough that the larger ones compress the air ahead of them into a bright, explosive fireball.`,
	msg`The number of meteors you see depends on your location, the darkness and clarity of the sky, and the shower's activity that year. A high radiant and a dark sky usually offer better viewing.`,
]

export const perseidsEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.Perseids,
	isActive: isPerseidsPeak,
	run: () =>
		import('../events/meteor-shower').then((module) =>
			module.launchMeteorShowerScene({ eventId: SeasonalEventId.Perseids }),
		),
	tileAccent: {
		colors: ['#cfe0ff', '#6f8fd0', '#1b2a3c', '#fff0c4', '#cfe0ff'],
	},
}

function isPerseidsPeak({ date }: SeasonalEventContext) {
	return PERSEIDS_PEAK_DATES.has(date.toString())
}
