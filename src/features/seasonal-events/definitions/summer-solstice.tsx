import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { Hemisphere, SeasonalEventId } from '../core/types'

const SUMMER_SOLSTICE_DATES_NORTHERN = new Set([
	'2026-06-21',
	'2027-06-21',
	'2028-06-20',
	'2029-06-21',
	'2030-06-21',
	'2031-06-21',
	'2032-06-20',
	'2033-06-21',
	'2034-06-21',
	'2035-06-21',
	'2036-06-20',
	'2037-06-21',
	'2038-06-21',
	'2039-06-21',
	'2040-06-20',
	'2041-06-20',
	'2042-06-21',
	'2043-06-21',
])

const SUMMER_SOLSTICE_DATES_SOUTHERN = new Set([
	'2026-12-21',
	'2027-12-22',
	'2028-12-21',
	'2029-12-21',
	'2030-12-21',
	'2031-12-22',
	'2032-12-21',
	'2033-12-21',
	'2034-12-21',
	'2035-12-22',
	'2036-12-21',
	'2037-12-21',
	'2038-12-21',
	'2039-12-22',
	'2040-12-21',
	'2041-12-21',
	'2042-12-21',
	'2043-12-22',
])

const DETAILS = [
	msg`The summer solstice marks the longest day of the year, when the sun reaches its highest path across the sky.`,
	msg`Ancient monuments such as Stonehenge are aligned with the solstice sunrise, and midsummer festivals across many cultures celebrate light and abundance.`,
	msg`Bonfires, late gatherings, and all-night vigils have long been part of welcoming this turning point of the year.`,
	msg`On the longest day, twilight stretches out for hours and full darkness may never arrive.`,
	msg`Above the Arctic Circle, the sun doesn't set at all — it traces a low circle along the horizon and starts climbing again. This is the midnight sun, and it lasts for weeks.`,
]

export const summerSolsticeEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.SummerSolstice,
	isActive: isSummerSolstice,
	run: () =>
		import('../events/season').then((module) =>
			module.launchSeasonScene({
				eventId: SeasonalEventId.SummerSolstice,
				season: 'summer',
			}),
		),
	tileAccent: {
		colors: ['#e0a860', '#b56f45', '#33473f', '#3c4a63', '#e0a860'],
	},
}

function isSummerSolstice({ date, hemisphere }: SeasonalEventContext) {
	const solsticeDates =
		hemisphere === Hemisphere.Southern
			? SUMMER_SOLSTICE_DATES_SOUTHERN
			: SUMMER_SOLSTICE_DATES_NORTHERN
	return solsticeDates.has(date.toString())
}
