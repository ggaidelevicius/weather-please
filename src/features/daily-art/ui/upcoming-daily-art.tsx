import { Trans } from '@lingui/react/macro'

import type { DailyArtSettings } from '../model/daily-art'

import { getCurrentDate } from '../../../shared/lib/time'
import { getDailyArt, getDailyArtDay } from '../model/daily-art'
import { DailyArtPreview } from './daily-art-preview'

const UPCOMING_DAYS = [0, 1, 2]

/** The pictures these settings would show over the next few days. */
export const UpcomingDailyArt = ({
	locale,
	settings,
}: Readonly<{ locale: string; settings: DailyArtSettings }>) => {
	const today = getCurrentDate()

	return (
		<ul className="grid grid-cols-3 gap-2.5">
			{UPCOMING_DAYS.map((offset) => {
				const date = today.add({ days: offset })
				const art = getDailyArt({ ...settings, day: getDailyArtDay(date) })
				return (
					<li key={offset}>
						<span className="block aspect-8/5 overflow-hidden rounded-[9px] bg-dark-700">
							<DailyArtPreview
								{...art}
								vividness={settings.dailyArtVividness}
							/>
						</span>
						<span className="mt-1.5 block text-[13px] leading-4.5 text-white/64 first-letter:uppercase">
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
