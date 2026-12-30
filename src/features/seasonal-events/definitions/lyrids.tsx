import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const LYRIDS_PEAK_DATES = new Set([
	'2026-04-22',
	'2026-04-23',
	'2027-04-22',
	'2027-04-23',
	'2028-04-22',
	'2028-04-23',
	'2029-04-22',
	'2029-04-23',
	'2030-04-22',
	'2030-04-23',
	'2031-04-22',
	'2031-04-23',
	'2032-04-22',
	'2032-04-23',
	'2033-04-22',
	'2033-04-23',
	'2034-04-22',
	'2034-04-23',
	'2035-04-22',
	'2035-04-23',
	'2036-04-22',
	'2036-04-23',
	'2037-04-22',
	'2037-04-23',
	'2038-04-22',
	'2038-04-23',
	'2039-04-22',
	'2039-04-23',
	'2040-04-22',
	'2040-04-23',
	'2041-04-22',
	'2041-04-23',
	'2042-04-22',
	'2042-04-23',
	'2043-04-22',
	'2043-04-23',
])

const DETAILS = [
	msg`The Lyrids appear each year in late April, with meteors radiating from the constellation Lyra.`,
	msg`They are typically a gentle shower that rewards patient skywatching.`,
	msg`Historical Chinese records describe displays of Lyrid meteors more than two thousand six hundred years ago.`,
	msg`The shower originates from Comet Thatcher, which returns to the inner solar system roughly every four hundred and fifteen years.`,
	msg`Chinese records from 687 BC describe "stars falling like rain" — the oldest known account of the Lyrids, and one of the oldest documented meteor observations of any kind.`,
	msg`Comet Thatcher, the shower's parent body, won't return to the inner solar system until roughly the year 2283.`,
]

export const lyridsEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.Lyrids,
	isActive: isLyridsPeak,
	run: () =>
		import('../events/meteor-shower').then((module) =>
			module.launchMeteorShowerScene({ eventId: SeasonalEventId.Lyrids }),
		),
	tileAccent: {
		colors: ['#cfe0ff', '#6f8fd0', '#1b2a3c', '#fff0c4', '#cfe0ff'],
	},
}

function isLyridsPeak({ date }: SeasonalEventContext) {
	return LYRIDS_PEAK_DATES.has(date.toString())
}
