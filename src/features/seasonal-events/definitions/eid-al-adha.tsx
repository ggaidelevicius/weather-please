import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

// First day of the festival in the Umm al-Qura calendar. Local moon sightings can
// move it by a day.
const EID_AL_ADHA_DATES = new Set([
	'2026-05-27',
	'2027-05-16',
	'2028-05-05',
	'2029-04-24',
	'2030-04-13',
	'2031-04-02',
	'2032-03-22',
	'2033-03-11',
	'2034-03-01',
	'2035-02-18',
	'2036-02-07',
	'2037-01-26',
	'2038-01-16',
	'2039-01-05',
	'2039-12-26',
	'2040-12-14',
	'2041-12-04',
	'2042-11-23',
	'2043-11-12',
])

const DETAILS = [
	msg`Eid al-Adha is one of the most important festivals in Islam, closely linked to the season of the Hajj pilgrimage.`,
	msg`It centres on devotion, sacrifice, and the responsibility of generosity toward others.`,
	msg`The holiday commemorates the story of Ibrahim and his willingness to sacrifice in obedience to God.`,
	msg`Acts of charity, the sharing of food, and care for family, neighbours, and those in need form the heart of the celebration.`,
	msg`The meat from the sacrifice is traditionally divided into three equal parts: one for the family, one for friends and neighbours, and one for those in need.`,
	msg`This three-way split is central to the holiday's meaning — the act of giving is built directly into the ritual itself.`,
]

export const eidAlAdhaEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.EidAlAdha,
	isActive: isEidAlAdha,
	run: () =>
		import('../events/eid-al-adha').then((module) =>
			module.launchEidAlAdhaScene(),
		),
	tileAccent: {
		colors: ['#dfe8f2', '#7f97ad', '#24384a', '#9fb4c6', '#dfe8f2'],
	},
}

function isEidAlAdha({ date }: SeasonalEventContext) {
	return EID_AL_ADHA_DATES.has(date.toString())
}
