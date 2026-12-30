import { msg } from '@lingui/core/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

const HALLOWEEN_MONTH = 10

const HALLOWEEN_DAY = 31

const DETAILS = [
	msg`Halloween is a night shaped by costumes, stories, and a playful sense of unease.`,
	msg`It invites friendly fear, shared laughter, and a little mischief.`,
	msg`The celebration grew from the ancient festival of Samhain and the later observance of All Hallows’ Eve, blending seasonal rites with remembrance of the dead.`,
	msg`Over time it evolved into a community tradition of visiting, disguises, and shared treats.`,
	msg`Carved pumpkins, sweets, and playful scares echo much older customs of lanterns, bonfires, and protective charms.`,
	msg`Costumes may be heroic, humorous, or unsettling, allowing people to step briefly into different roles.`,
	msg`Jack-o'-lanterns were originally carved from turnips in Ireland and Scotland — the pumpkin version is a North American adaptation, chosen because pumpkins were bigger and easier to hollow out.`,
	msg`The tradition of trick-or-treating in its modern form only became widespread in the 1950s, though the custom of going door to door in disguise is centuries older.`,
]

export const halloweenEvent: SeasonalEvent = {
	details: DETAILS,
	id: SeasonalEventId.Halloween,
	isActive: isHalloween,
	run: () =>
		import('../events/halloween').then((module) =>
			module.launchHalloweenScene(),
		),
	tileAccent: {
		colors: ['#ffa24a', '#ffd45c', '#4a5b64', '#11171d', '#ffa24a'],
	},
}

function isHalloween({ date }: SeasonalEventContext) {
	return date.month === HALLOWEEN_MONTH && date.day === HALLOWEEN_DAY
}
