import type { ReactNode } from 'react'

import { Trans } from '@lingui/react/macro'

import type { CalendarEvent } from '../model/calendar-event'

import { getDateTime } from '../../../shared/lib/time'

export type DayGroup = {
	date: Temporal.PlainDate
	events: CalendarEvent[]
}

// Events already running are grouped under today, regardless of when they
// started, since that is when they are actionable.
export const groupEventsByDay = ({
	events,
	now,
}: Readonly<{
	events: CalendarEvent[]
	now: number
}>): DayGroup[] => {
	const dayGroups: DayGroup[] = []

	for (const event of events) {
		const effectiveStart = Math.max(event.startTimestamp, now)
		const date = getDateTime({ timestamp: effectiveStart }).toPlainDate()
		const currentGroup = dayGroups[dayGroups.length - 1]

		if (currentGroup?.date.equals(date)) {
			currentGroup.events.push(event)
		} else {
			dayGroups.push({ date, events: [event] })
		}
	}

	return dayGroups
}

export const getEventTimeLabel = ({
	event,
	locale,
	now,
}: Readonly<{
	event: CalendarEvent
	locale: string
	now: number
}>): ReactNode => {
	if (event.isAllDay) {
		return <Trans>All day</Trans>
	}

	if (event.startTimestamp <= now) {
		return <Trans>Now</Trans>
	}

	return getDateTime({ timestamp: event.startTimestamp }).toLocaleString(
		locale,
		{
			hour: 'numeric',
			minute: '2-digit',
		},
	)
}

export const formatDurationLabel = (
	startTimestamp: number,
	endTimestamp: number,
): ReactNode => {
	const totalMinutes = Math.round((endTimestamp - startTimestamp) / 60_000)
	const hours = Math.floor(totalMinutes / 60)
	const minutes = totalMinutes % 60

	if (hours === 0) {
		return <Trans>{minutes}m</Trans>
	}

	if (minutes === 0) {
		return <Trans>{hours}h</Trans>
	}

	return (
		<Trans>
			{hours}h {minutes}m
		</Trans>
	)
}
