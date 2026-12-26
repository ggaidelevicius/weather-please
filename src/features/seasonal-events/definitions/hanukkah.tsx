import { Trans } from '@lingui/react/macro'

import type { SeasonalEvent, SeasonalEventContext } from '../core/types'

import { SeasonalEventId } from '../core/types'

// The evening the first candle is lit, which is the day before 25 Kislev.
const HANUKKAH_START_DATES = new Set([
	'2026-12-04',
	'2027-12-24',
	'2028-12-12',
	'2029-12-01',
	'2030-12-20',
	'2031-12-09',
	'2032-11-27',
	'2033-12-16',
	'2034-12-06',
	'2035-12-25',
	'2036-12-13',
	'2037-12-02',
	'2038-12-21',
	'2039-12-11',
	'2040-11-29',
	'2041-12-17',
	'2042-12-07',
	'2043-12-26',
])

const EventDetails = () => (
	<>
		<h2>
			<Trans>Overview</Trans>
		</h2>
		<p>
			<Trans>
				Hanukkah is a Jewish festival of lights, observed over eight nights.
			</Trans>
		</p>
		<p>
			<Trans>
				Each evening, another candle is added to the menorah, gradually building
				the display of light.
			</Trans>
		</p>

		<h2>
			<Trans>History and meaning</Trans>
		</h2>
		<p>
			<Trans>
				The festival commemorates the rededication of the Second Temple in
				Jerusalem.
			</Trans>
		</p>
		<p>
			<Trans>
				According to tradition, a small supply of oil, meant for one day, lasted
				eight.
			</Trans>
		</p>

		<h2>
			<Trans>Traditions</Trans>
		</h2>
		<p>
			<Trans>
				Families gather to light the menorah, sing songs, and play games such as
				dreidel.
			</Trans>
		</p>
		<p>
			<Trans>
				Foods fried in oil, including latkes and sufganiyot, reflect the central
				symbol of the story.
			</Trans>
		</p>

		<h2>
			<Trans>Good to know</Trans>
		</h2>
		<p>
			<Trans>
				The menorah is placed in a window or doorway so the light faces outward
				— the tradition is specifically about making the flames visible to
				passersby.
			</Trans>
		</p>
		<p>
			<Trans>
				Dreidel, often dismissed as a children&apos;s game, was historically
				used as a cover for Torah study during periods when it was outlawed.
				Each Hebrew letter on its sides forms an acronym: &quot;A great miracle
				happened there.&quot;
			</Trans>
		</p>
	</>
)

export const hanukkahEvent: SeasonalEvent = {
	details: EventDetails,
	id: SeasonalEventId.Hanukkah,
	isActive: isHanukkah,
	run: () =>
		import('../events/hanukkah').then((module) => module.launchHanukkahGlow()),
	tileAccent: {
		colors: ['#e0f2fe', '#60a5fa', '#fbbf24', '#fde68a', '#e0f2fe'],
	},
}

function isHanukkah({ date }: SeasonalEventContext) {
	return HANUKKAH_START_DATES.has(date.toString())
}
