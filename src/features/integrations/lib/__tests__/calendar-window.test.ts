import { describe, expect, it } from 'vitest'

import type { CalendarEvent } from '../../model/calendar-event'

import { getSystemTimeZone } from '../../../../shared/lib/time'
import {
	getEventsInWindow,
	getUpcomingEventsWindowEnd,
} from '../calendar-window'

describe('getUpcomingEventsWindowEnd', () => {
	it.each([
		['2026-06-19T09:30', 7, '2026-06-26T00:00'],
		['2026-06-19T00:00', 7, '2026-06-26T00:00'],
		['2026-06-19T23:59', 4, '2026-06-23T00:00'],
		['2026-06-19T09:30', 1, '2026-06-20T00:00'],
	])('from %s, covers %i whole days until %s', (start, days, end) => {
		const now = Temporal.ZonedDateTime.from(`${start}[Australia/Perth]`)
		const expected = Temporal.ZonedDateTime.from(`${end}[Australia/Perth]`)

		expect(getUpcomingEventsWindowEnd({ days, now }).equals(expected)).toBe(
			true,
		)
	})

	it.each([
		['2026-03-06T12:00', '2026-03-09T00:00'],
		['2026-10-30T12:00', '2026-11-02T00:00'],
	])('ends at midnight when daylight saving changes after %s', (start, end) => {
		const now = Temporal.ZonedDateTime.from(`${start}[America/New_York]`)
		const expected = Temporal.ZonedDateTime.from(`${end}[America/New_York]`)

		expect(getUpcomingEventsWindowEnd({ days: 3, now }).equals(expected)).toBe(
			true,
		)
	})
})

describe('getEventsInWindow', () => {
	const getTimestamp = (dateTime: string) =>
		Temporal.PlainDateTime.from(dateTime).toZonedDateTime(getSystemTimeZone())
			.epochMilliseconds
	const createEvent = ({
		end,
		id,
		start,
	}: Readonly<{ end: string; id: string; start: string }>): CalendarEvent => ({
		accountId: 'account',
		description: null,
		endTimestamp: getTimestamp(end),
		icalUid: null,
		id,
		isAllDay: false,
		location: null,
		startTimestamp: getTimestamp(start),
		subject: id,
		webLink: null,
	})
	const events = [
		createEvent({
			end: '2026-06-19T09:00',
			id: 'finished',
			start: '2026-06-19T08:00',
		}),
		createEvent({
			end: '2026-06-19T10:00',
			id: 'running',
			start: '2026-06-18T22:00',
		}),
		createEvent({
			end: '2026-06-22T23:59',
			id: 'late on monday',
			start: '2026-06-22T23:00',
		}),
		createEvent({
			end: '2026-06-24T00:00',
			id: 'all of tuesday',
			start: '2026-06-23T00:00',
		}),
	]
	const now = getTimestamp('2026-06-19T09:30')

	it.each([
		[1, ['running']],
		[4, ['running', 'late on monday']],
		[5, ['running', 'late on monday', 'all of tuesday']],
	])('keeps unfinished events that start within %i days', (days, expected) => {
		expect(
			getEventsInWindow({ days, events, now }).map(({ id }) => id),
		).toEqual(expected)
	})
})
