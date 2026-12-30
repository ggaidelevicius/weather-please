import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const ORIONIDS_PEAK_DATES = new Set([
	'2026-10-21',
	'2026-10-22',
	'2027-10-21',
	'2027-10-22',
	'2028-10-21',
	'2028-10-22',
	'2029-10-21',
	'2029-10-22',
	'2030-10-21',
	'2030-10-22',
	'2031-10-21',
	'2031-10-22',
	'2032-10-21',
	'2032-10-22',
	'2033-10-21',
	'2033-10-22',
	'2034-10-21',
	'2034-10-22',
	'2035-10-21',
	'2035-10-22',
	'2036-10-21',
	'2036-10-22',
	'2037-10-21',
	'2037-10-22',
	'2038-10-21',
	'2038-10-22',
	'2039-10-21',
	'2039-10-22',
	'2040-10-21',
	'2040-10-22',
	'2041-10-21',
	'2041-10-22',
	'2042-10-21',
	'2042-10-22',
	'2043-10-21',
	'2043-10-22',
])

const DETAILS = [
	msg`The Orionids are an annual meteor shower formed from debris left by Halley’s Comet, reaching their peak in October.`,
	msg`Their meteors appear to radiate from the region near the constellation Orion, a figure long woven into myth and storytelling.`,
	msg`The Orionids are visible from both hemispheres and are known for producing bright, fast-moving meteors.`,
	msg`Their peak often coincides with long, dark viewing hours, when observing conditions are especially favourable.`,
	msg`Each Orionid meteor is a tiny grain of dust shed by Halley's Comet — the same object that people have been watching and recording since at least 240 BC.`,
	msg`The meteors enter the atmosphere at about 66 km/s, among the fastest of any annual shower, which is why they often leave persistent glowing trails.`,
]

export const orionidsEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.Orionids,
	isActive: isOrionidsPeak,
	run: () =>
		import('../events/meteor-shower').then((module) =>
			module.launchMeteorShowerScene({ eventId: SeasonalEventId.Orionids }),
		),
	tileAccent: {
		colors: ['#cfe0ff', '#6f8fd0', '#1b2a3c', '#fff0c4', '#cfe0ff'],
	},
}

function isOrionidsPeak({ date }: SeasonalEventContext) {
	return ORIONIDS_PEAK_DATES.has(date.toString())
}
