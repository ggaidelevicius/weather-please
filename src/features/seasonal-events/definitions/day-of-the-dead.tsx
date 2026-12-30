import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const DAY_OF_THE_DEAD_MONTH = 11

const DAY_OF_THE_DEAD_DAYS = new Set([1, 2])

const DETAILS = [
	msg`Day of the Dead is a celebration of life, memory, and the enduring bond between the living and those who have passed.`,
	msg`Rather than a solemn farewell, it treats remembrance as something vibrant, communal, and alive.`,
	msg`The tradition grows from Indigenous Mexican beliefs about death and the afterlife, later blending with Catholic observances of All Saints’ and All Souls’ Days.`,
	msg`It is observed across November 1 and 2, with the first day often honouring children and the second devoted to adults.`,
	msg`Marigolds, papel picado, sugar skulls, candles, and favourite foods form a visual language of welcome and connection.`,
	msg`Ofrendas commonly include water, salt, and cherished photographs, creating a space where memory feels both intimate and shared.`,
	msg`Families spend the night in cemeteries, cleaning graves, laying marigold paths, and sharing meals beside the headstones. It's social, warm, and often funny — people tell stories and play music until morning.`,
	msg`The marigold paths (cempasúchil) aren't just decorative. Their strong scent is believed to guide the dead back to the living world for the night.`,
]

export const dayOfTheDeadEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.DayOfTheDead,
	isActive: isDayOfTheDead,
	run: () =>
		import('../events/day-of-the-dead').then((module) =>
			module.launchDayOfTheDead(),
		),
	tileAccent: {
		colors: ['#fef3c7', '#fdba74', '#fb7185', '#f59e0b', '#fef3c7'],
	},
}

function isDayOfTheDead({ date }: SeasonalEventContext) {
	return (
		date.month === DAY_OF_THE_DEAD_MONTH && DAY_OF_THE_DEAD_DAYS.has(date.day)
	)
}
