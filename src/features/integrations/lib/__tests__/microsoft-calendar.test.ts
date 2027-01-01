import { afterEach, describe, expect, it, vi } from 'vitest'

import { CalendarReauthRequiredError } from '../calendar-reauth-error'
import { fetchUpcomingCalendarEvents } from '../microsoft-calendar'

const stubGraphResponse = (body: unknown, status = 200) => {
	const fetchMock = vi.fn(async () => ({
		json: async () => body,
		ok: status >= 200 && status <= 299,
		status,
	}))
	vi.stubGlobal('fetch', fetchMock)

	return fetchMock
}

const createGraphEvent = (overrides: Record<string, unknown> = {}) => ({
	bodyPreview: 'Discuss progress and blockers',
	end: { dateTime: '2026-06-12T11:00:00.0000000' },
	id: 'event-1',
	isAllDay: false,
	start: { dateTime: '2026-06-12T10:00:00.0000000' },
	subject: 'Standup',
	webLink: 'https://outlook.live.com/calendar/item/1',
	...overrides,
})

afterEach(() => {
	vi.unstubAllGlobals()
})

describe('fetchUpcomingCalendarEvents', () => {
	it('requests a calendar view window with the access token and timezone', async () => {
		const fetchMock = stubGraphResponse({ value: [createGraphEvent()] })

		await fetchUpcomingCalendarEvents({
			accessToken: 'access-token',
			accountId: 'account-1',
			now: Temporal.Instant.from('2026-06-12T12:00:00Z'),
			timeZone: 'Australia/Melbourne',
		})

		const [requestUrl, requestInit] = fetchMock.mock.calls[0] as unknown as [
			string,
			RequestInit,
		]
		const url = new URL(requestUrl)

		expect(url.origin).toBe('https://graph.microsoft.com')
		expect(url.pathname).toBe('/v1.0/me/calendarView')
		expect(url.searchParams.get('$select')).toContain('bodyPreview')
		expect(url.searchParams.get('$select')).toContain('responseStatus')
		expect(url.searchParams.get('startDateTime')).toBe(
			'2026-06-12T12:00:00.000Z',
		)
		expect(url.searchParams.get('$top')).toBe('50')
		expect(url.searchParams.get('endDateTime')).toBe('2026-06-18T14:00:00.000Z')
		expect(requestInit.cache).toBe('no-store')
		expect(requestInit.headers).toMatchObject({
			Authorization: 'Bearer access-token',
			Prefer: 'outlook.timezone="Australia/Melbourne"',
		})
	})

	it('maps and sorts events by start time, stamping the source account', async () => {
		stubGraphResponse({
			value: [
				createGraphEvent({
					iCalUId: 'ical-later',
					id: 'later',
					location: { displayName: 'Meeting room 3' },
					start: { dateTime: '2026-06-12T15:00:00.0000000' },
				}),
				createGraphEvent({
					bodyPreview: '   ',
					iCalUId: null,
					id: 'earlier',
					start: { dateTime: '2026-06-12T09:00:00.0000000' },
					subject: null,
					webLink: null,
				}),
			],
		})

		const events = await fetchUpcomingCalendarEvents({
			accessToken: 'access-token',
			accountId: 'account-1',
			timeZone: 'Australia/Melbourne',
		})

		expect(events.map((event) => event.id)).toEqual(['earlier', 'later'])
		expect(events[0]?.accountId).toBe('account-1')
		expect(events[0]?.description).toBeNull()
		expect(events[0]?.icalUid).toBeNull()
		expect(events[0]?.location).toBeNull()
		expect(events[0]?.subject).toBe('')
		expect(events[0]?.webLink).toBeNull()
		expect(events[1]?.icalUid).toBe('ical-later')
		expect(events[1]?.description).toBe('Discuss progress and blockers')
		expect(events[1]?.location).toBe('Meeting room 3')
		expect(events[1]?.startTimestamp).toBe(
			Temporal.Instant.from('2026-06-12T05:00:00Z').epochMilliseconds,
		)
	})

	it('skips declined invitations', async () => {
		stubGraphResponse({
			value: [
				createGraphEvent({
					id: 'declined',
					responseStatus: { response: 'declined' },
				}),
				createGraphEvent({
					id: 'unanswered',
					responseStatus: { response: 'notResponded' },
				}),
				createGraphEvent({
					id: 'organizer',
					responseStatus: { response: 'organizer' },
				}),
				createGraphEvent({ id: 'no-response', responseStatus: null }),
			],
		})

		const events = await fetchUpcomingCalendarEvents({
			accessToken: 'access-token',
			accountId: 'account-1',
			timeZone: 'UTC',
		})

		expect(events.map(({ id }) => id)).toEqual([
			'unanswered',
			'organizer',
			'no-response',
		])
	})

	it('accepts provider fractional seconds while preserving explicit offsets', async () => {
		stubGraphResponse({
			value: [
				createGraphEvent({
					end: { dateTime: '2026-11-01T07:00:00.7654321Z' },
					start: { dateTime: '2026-11-01T01:30:00.1234567-05:00' },
				}),
			],
		})
		const [event] = await fetchUpcomingCalendarEvents({
			accessToken: 'access-token',
			accountId: 'account-1',
			timeZone: 'America/New_York',
		})
		expect(event.startTimestamp).toBe(
			Temporal.Instant.from('2026-11-01T06:30:00.1234567Z').epochMilliseconds,
		)
		expect(event.endTimestamp).toBe(
			Temporal.Instant.from('2026-11-01T07:00:00.7654321Z').epochMilliseconds,
		)
	})

	it('interprets offset-free timestamps in the requested zone across daylight saving', async () => {
		stubGraphResponse({
			value: [
				createGraphEvent({
					end: { dateTime: '2026-03-08T03:30:00.0000000' },
					start: { dateTime: '2026-03-08T01:30:00.0000000' },
				}),
			],
		})
		const [event] = await fetchUpcomingCalendarEvents({
			accessToken: 'access-token',
			accountId: 'account-1',
			timeZone: 'America/New_York',
		})
		expect(event.startTimestamp).toBe(
			Temporal.Instant.from('2026-03-08T06:30:00Z').epochMilliseconds,
		)
		expect(event.endTimestamp - event.startTimestamp).toBe(60 * 60_000)
	})

	it('rejects invalid calendar dates instead of normalizing them to another day', async () => {
		stubGraphResponse({
			value: [createGraphEvent({ start: { dateTime: '2026-02-30T10:00:00' } })],
		})
		await expect(
			fetchUpcomingCalendarEvents({
				accessToken: 'access-token',
				accountId: 'account-1',
				timeZone: 'Australia/Melbourne',
			}),
		).rejects.toThrow()
	})

	it('requires reauthorisation when the access token is rejected', async () => {
		stubGraphResponse({ error: { code: 'InvalidAuthenticationToken' } }, 401)

		await expect(
			fetchUpcomingCalendarEvents({
				accessToken: 'expired-token',
				accountId: 'account-1',
				timeZone: 'Australia/Melbourne',
			}),
		).rejects.toBeInstanceOf(CalendarReauthRequiredError)
	})

	it('throws on a malformed calendar response', async () => {
		stubGraphResponse({ value: [{ id: 'missing-fields' }] })

		await expect(
			fetchUpcomingCalendarEvents({
				accessToken: 'access-token',
				accountId: 'account-1',
				timeZone: 'Australia/Melbourne',
			}),
		).rejects.toThrow(/Invalid calendar response/)
	})
})
