import { Trans } from '@lingui/react/macro'

import type { DailyArtSettings } from '../model/daily-art'

import { getCurrentDate } from '../../../shared/lib/time'
import { getDailyArtDay, getDailyArtId } from '../model/daily-art'
import { DailyArtPreview } from './daily-art-preview'

const UPCOMING_DAYS = [0, 1, 2]

/** The pictures these settings would show over the next few days. */
export const UpcomingDailyArt = ({
	locale,
	settings,
}: Readonly<{ locale: string; settings: DailyArtSettings }>) => {
	const today = getCurrentDate()

	return (
		<ul className="grid grid-cols-3 gap-3">
			{UPCOMING_DAYS.map((offset) => {
				const date = today.add({ days: offset })
				const day = getDailyArtDay(date)
				return (
					<li key={offset}>
						<span className="block aspect-8/5 overflow-hidden rounded-lg bg-dark-700">
							<DailyArtPreview
								day={day}
								id={getDailyArtId({ ...settings, day })}
								vividness={settings.dailyArtVividness}
							/>
						</span>
						<span className="mt-2 block text-sm text-dark-200 first-letter:uppercase">
							{offset === 0 ? (
								<Trans>Today</Trans>
							) : offset === 1 ? (
								<Trans>Tomorrow</Trans>
							) : (
								date.toLocaleString(locale, { weekday: 'long' })
							)}
						</span>
					</li>
				)
			})}
		</ul>
	)
}
