import { Trans } from '@lingui/react/macro'

import type { CalendarAccountSummary } from '../hooks/use-calendar-connection'
import type { CalendarEvent } from '../model/calendar-event'

import { getDateTime } from '../../../shared/lib/time'
import { AgendaEvent } from './agenda-event'
import { groupEventsByDay } from './calendar-event-labels'

export const EventAgenda = ({
	accounts,
	events,
	locale,
	now,
}: Readonly<{
	accounts: CalendarAccountSummary[]
	events: CalendarEvent[]
	locale: string
	now: number
}>) => {
	const today = getDateTime({ timestamp: now }).toPlainDate()

	return (
		<>
			<h2 className="sr-only">
				<Trans>Upcoming calendar events</Trans>
			</h2>
			<div className="grid gap-5">
				{groupEventsByDay({ events, now }).map((group) => (
					<section key={group.date.toString()}>
						<h3 className="mb-1.75 text-[13px] text-(--muted-text) first-letter:uppercase">
							{getRelativeDayName({ date: group.date, locale, today })}
						</h3>
						<ul className="grid grid-cols-1 gap-2.5">
							{group.events.map((event) => (
								<AgendaEvent
									account={accounts.find(
										({ accountId }) => accountId === event.accountId,
									)}
									event={event}
									key={`${event.accountId}:${event.id}`}
									locale={locale}
									now={now}
								/>
							))}
						</ul>
					</section>
				))}
			</div>
		</>
	)
}

export const getRelativeDayName = ({
	date,
	locale,
	today,
}: Readonly<{
	date: Temporal.PlainDate
	locale: string
	today: Temporal.PlainDate
}>): string => {
	const dayCount = today.until(date, { largestUnit: 'day' }).days

	return dayCount <= 1
		? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
				dayCount,
				'day',
			)
		: date.toLocaleString(locale, { weekday: 'long' })
}
