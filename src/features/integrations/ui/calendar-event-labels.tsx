import type { ReactNode } from 'react'

import { Trans } from '@lingui/react/macro'

import type { CalendarEvent } from '../model/calendar-event'

import { getDateTime } from '../../../shared/lib/time'

const MINUTES_PER_DAY = 24 * 60
const MILLISECONDS_PER_DAY = MINUTES_PER_DAY * 60_000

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

// Once an event is under way, what is left of it matters more than how long it
// runs in total.
export const getEventDurationLabel = ({
	event,
	locale,
	now,
}: Readonly<{
	event: CalendarEvent
	locale: string
	now: number
}>): ReactNode => {
	const isUnderWay = event.startTimestamp <= now

	if (isUnderWay && !isSingleDay(event)) {
		const timeLeft = getTimeLeftLabel({ event, locale, now })
		return <Trans>{timeLeft} left</Trans>
	}

	return event.isAllDay
		? null
		: formatDuration({
				locale,
				milliseconds: event.endTimestamp - event.startTimestamp,
			})
}

/** Whether "All day" already says everything about how long an event lasts. */
const isSingleDay = ({
	endTimestamp,
	isAllDay,
	startTimestamp,
}: CalendarEvent): boolean =>
	isAllDay && countDays({ from: startTimestamp, to: endTimestamp }) <= 1

// Counts dates rather than hours, so that it goes down at midnight. An all-day
// event ends at the midnight after its last day, which counts today too.
const getTimeLeftLabel = ({
	event: { endTimestamp, isAllDay },
	locale,
	now,
}: Readonly<{
	event: CalendarEvent
	locale: string
	now: number
}>): ReactNode => {
	const milliseconds = endTimestamp - now

	return isAllDay || milliseconds >= MILLISECONDS_PER_DAY
		? formatDays({ days: countDays({ from: now, to: endTimestamp }), locale })
		: formatDuration({ locale, milliseconds })
}

const countDays = ({
	from,
	to,
}: Readonly<{ from: number; to: number }>): number =>
	getDateTime({ timestamp: from })
		.toPlainDate()
		.until(getDateTime({ timestamp: to }).toPlainDate(), {
			largestUnit: 'day',
		}).days

const formatDays = ({
	days,
	locale,
}: Readonly<{ days: number; locale: string }>): string =>
	new Intl.NumberFormat(locale, {
		style: 'unit',
		unit: 'day',
		unitDisplay: 'long',
	}).format(days)

// Hours stop meaning much after a day, so longer events are rounded to days.
const formatDuration = ({
	locale,
	milliseconds,
}: Readonly<{ locale: string; milliseconds: number }>): ReactNode => {
	// Rounds up, so that the last minute is not shown as none.
	const totalMinutes = Math.ceil(milliseconds / 60_000)

	if (totalMinutes >= MINUTES_PER_DAY) {
		return formatDays({
			days: Math.round(totalMinutes / MINUTES_PER_DAY),
			locale,
		})
	}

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
