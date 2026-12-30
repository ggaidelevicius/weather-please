import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const VALENTINES_MONTH = 2

const VALENTINES_DAY = 14

const DETAILS = [
	msg`Valentine’s Day celebrates affection in many forms, from romantic love to friendship and quiet acts of care.`,
	msg`It's often less about grand gestures and more about letting someone know they're on your mind.`,
	msg`The holiday draws on legends of Saint Valentine and the traditions of medieval courtly love.`,
	msg`By the eighteenth century, handwritten notes and printed cards had helped turn the day into a ritual of letters and messages.`,
	msg`Hearts, roses, and red ribbons became familiar symbols of devotion, warmth, and connection.`,
	msg`Shared sweets, flowers, and small gifts keep the celebration intimate and personal.`,
	msg`The oldest known Valentine is a fifteenth-century poem, written from a cell in the Tower of London — a love letter composed under the worst possible circumstances.`,
	msg`Centuries later, people still reach for pen and paper when a text won't do.`,
]

export const valentinesEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.ValentinesDay,
	isActive: isValentinesDay,
	run: () =>
		import('../events/valentines').then((module) =>
			module.launchValentinesScene(),
		),
	tileAccent: {
		colors: ['#ffb7a0', '#e87a9c', '#46294a', '#ffd08a', '#ffb7a0'],
	},
}

function isValentinesDay({ date }: SeasonalEventContext) {
	return date.month === VALENTINES_MONTH && date.day === VALENTINES_DAY
}
