import type { CalendarEvent } from '../model/calendar-event'

import { getDateTime } from '../../../shared/lib/time'

// A week is the most that weekday names can label without repeating one.
export const MAXIMUM_CALENDAR_DAYS = 7

// Applies to each account's request, which always covers the maximum days.
export const MAXIMUM_EVENTS_PER_ACCOUNT = 50

// Counts today as the first day and always ends at midnight, so that the last
// day is never cut short.
export const getUpcomingEventsWindowEnd = ({
	days,
	now,
}: Readonly<{
	days: number
	now: Temporal.ZonedDateTime
}>): Temporal.ZonedDateTime => now.startOfDay().add({ days }).startOfDay()

export const getEventsInWindow = ({
	days,
	events,
	now,
}: Readonly<{
	days: number
	events: readonly CalendarEvent[]
	now: number
}>): CalendarEvent[] => {
	const windowEnd = getUpcomingEventsWindowEnd({
		days,
		now: getDateTime({ timestamp: now }),
	}).epochMilliseconds

	return events.filter(
		(event) => event.endTimestamp > now && event.startTimestamp < windowEnd,
	)
}
