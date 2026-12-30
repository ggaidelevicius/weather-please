import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const GEMINIDS_PEAK_DATES = new Set([
	'2026-12-13',
	'2026-12-14',
	'2027-12-13',
	'2027-12-14',
	'2028-12-13',
	'2028-12-14',
	'2029-12-13',
	'2029-12-14',
	'2030-12-13',
	'2030-12-14',
	'2031-12-13',
	'2031-12-14',
	'2032-12-13',
	'2032-12-14',
	'2033-12-13',
	'2033-12-14',
	'2034-12-13',
	'2034-12-14',
	'2035-12-13',
	'2035-12-14',
	'2036-12-13',
	'2036-12-14',
	'2037-12-13',
	'2037-12-14',
	'2038-12-13',
	'2038-12-14',
	'2039-12-13',
	'2039-12-14',
	'2040-12-13',
	'2040-12-14',
	'2041-12-13',
	'2041-12-14',
	'2042-12-13',
	'2042-12-14',
	'2043-12-13',
	'2043-12-14',
])

const DETAILS = [
	msg`The Geminids are one of the strongest and most reliable meteor showers of the year, appearing each December with frequent, bright meteors.`,
	msg`They are especially known for their steady rates and vivid, often colourful trails.`,
	msg`Unlike most meteor showers, the Geminids originate from the asteroid 3200 Phaethon rather than a comet.`,
	msg`Because it behaves like both an asteroid and a comet, it is sometimes described as a “rock comet”.`,
	msg`Find a wide view of the sky, allow your eyes time to adjust, and settle in — the display often strengthens after midnight.`,
	msg`Whether your night air is warm or cool, a comfortable place to sit or lie back makes the experience far more enjoyable.`,
	msg`Geminid meteors move slower than most showers, which is part of what makes them so striking — they linger long enough to actually follow with your eyes.`,
	msg`Some appear white, others yellow or blue-green. The colour depends on the mineral composition of each grain of dust as it burns up.`,
]

export const geminidsEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.Geminids,
	isActive: isGeminidsPeak,
	run: () =>
		import('../events/meteor-shower').then((module) =>
			module.launchMeteorShowerScene({ eventId: SeasonalEventId.Geminids }),
		),
	tileAccent: {
		colors: ['#cfe0ff', '#6f8fd0', '#1b2a3c', '#fff0c4', '#cfe0ff'],
	},
}

function isGeminidsPeak({ date }: SeasonalEventContext) {
	return GEMINIDS_PEAK_DATES.has(date.toString())
}
