import type { ReactNode } from 'react'

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type { CalendarEvent } from '../../model/calendar-event'

import { UpcomingEvents } from '../upcoming-events'

const NOW = Temporal.Instant.from('2026-09-20T08:00:00Z').epochMilliseconds

let notifyResize: () => void = () => {}

vi.mock('@lingui/react/macro', () => ({
	Trans: ({ children }: { children: ReactNode }) => children,
}))

beforeEach(() => {
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect = vi.fn()
			observe = vi.fn()

			constructor(callback: () => void) {
				notifyResize = callback
			}
		},
	)
	vi.spyOn(Temporal.Now, 'timeZoneId').mockReturnValue('UTC')
})

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

it('opens the details of an event in place, and only offers to when there are some', () => {
	render(
		<UpcomingEvents
			{...createProps()}
			events={[
				createEvent({
					description: 'Review progress and anything blocking the team.',
					location: 'Meeting room 3',
					subject: 'Team standup',
					webLink: 'https://calendar.example/events/described-event',
				}),
				createEvent({ id: 'event-2', subject: 'Coffee with Alex' }),
			]}
		/>,
	)

	const button = screen.getByRole('button')
	expect(button).toHaveTextContent('Team standup')
	expect(button).toHaveAttribute('aria-expanded', 'false')
	expect(screen.queryByText('Meeting room 3')).toBeNull()

	fireEvent.click(button)

	expect(button).toHaveAttribute('aria-expanded', 'true')
	expect(screen.getByText('Meeting room 3')).toBeInTheDocument()
	expect(
		screen.getByText('Review progress and anything blocking the team.'),
	).toBeInTheDocument()
	expect(
		screen.getByRole('link', { name: 'Open in calendar' }),
	).toHaveAttribute('href', 'https://calendar.example/events/described-event')
})

it('groups tomorrow by the viewer calendar date across a daylight-saving change', () => {
	const timeZone = 'America/New_York'
	vi.spyOn(Temporal.Now, 'timeZoneId').mockReturnValue(timeZone)
	const appointment = Temporal.ZonedDateTime.from(
		`2026-03-08T09:30[${timeZone}]`,
	)
	render(
		<UpcomingEvents
			{...createProps()}
			events={[
				createEvent({
					endTimestamp: appointment.add({ hours: 1 }).epochMilliseconds,
					startTimestamp: appointment.epochMilliseconds,
				}),
			]}
			now={
				Temporal.ZonedDateTime.from(`2026-03-07T23:30[${timeZone}]`)
					.epochMilliseconds
			}
		/>,
	)

	expect(screen.getByRole('heading', { name: 'tomorrow' })).toBeInTheDocument()
	expect(screen.getByRole('listitem')).toHaveTextContent('9:30 AM, 1h')
})

it.each([
	{ expected: '23h 30m', hours: 23.5, locale: 'en-US' },
	{ expected: '1 day', hours: 24, locale: 'en-US' },
	{ expected: '2 days', hours: 46, locale: 'en-US' },
	{ expected: '13 days', hours: 302, locale: 'en-US' },
	{ expected: '13 Tage', hours: 302, locale: 'de' },
])(
	'shows an event lasting $hours hours as $expected',
	({ expected, hours, locale }) => {
		const startTimestamp = NOW + 1_800_000
		render(
			<UpcomingEvents
				{...createProps()}
				events={[
					createEvent({
						endTimestamp: startTimestamp + hours * 3_600_000,
						startTimestamp,
					}),
				]}
				locale={locale}
			/>,
		)

		expect(screen.getByRole('listitem').textContent).toMatch(
			new RegExp(`, ${expected}$`),
		)
	},
)

it.each([
	{
		end: '2026-09-30T00:00Z',
		expected: 'All day, 10 days left',
		isAllDay: true,
		now: '2026-09-20T08:00Z',
		situation: 'under way',
	},
	{
		end: '2026-09-30T00:00Z',
		expected: 'All day, 10 days left',
		isAllDay: true,
		now: '2026-09-20T23:59Z',
		situation: 'late on the same day',
	},
	{
		end: '2026-09-30T00:00Z',
		expected: 'All day, 9 days left',
		isAllDay: true,
		now: '2026-09-21T00:00Z',
		situation: 'a day later',
	},
	{
		end: '2026-09-21T00:00Z',
		expected: 'All day, 1 day left',
		isAllDay: true,
		now: '2026-09-20T08:00Z',
		situation: 'on its last day',
	},
	{
		end: '2026-09-28T17:00Z',
		expected: 'Now, 8 days left',
		isAllDay: false,
		now: '2026-09-20T08:00Z',
		situation: 'with set times',
	},
	{
		end: '2026-09-20T17:00Z',
		expected: 'Now, 8h 30m left',
		isAllDay: false,
		now: '2026-09-20T08:30Z',
		situation: 'with set times, in its last hours',
	},
])(
	'shows what is left of a long event $situation',
	({ end, expected, isAllDay, now }) => {
		render(
			<UpcomingEvents
				{...createProps()}
				events={[
					createEvent({
						endTimestamp: Temporal.Instant.from(end).epochMilliseconds,
						isAllDay,
						startTimestamp:
							Temporal.Instant.from('2026-09-16T00:00Z').epochMilliseconds,
						subject: '',
					}),
				]}
				now={Temporal.Instant.from(now).epochMilliseconds}
			/>,
		)

		expect(screen.getByRole('listitem')).toHaveTextContent(expected)
	},
)

it('only says "All day" for a single day, even when the clocks change', () => {
	const timeZone = 'America/New_York'
	vi.spyOn(Temporal.Now, 'timeZoneId').mockReturnValue(timeZone)
	const start = Temporal.ZonedDateTime.from(`2026-11-01T00:00[${timeZone}]`)
	render(
		<UpcomingEvents
			{...createProps()}
			events={[
				createEvent({
					endTimestamp: start.add({ days: 1 }).epochMilliseconds,
					isAllDay: true,
					startTimestamp: start.epochMilliseconds,
				}),
			]}
			now={start.add({ hours: 9 }).epochMilliseconds}
		/>,
	)

	expect(screen.getByRole('listitem').textContent).toMatch(/All day$/)
})

it.each([
	{ expected: '9:30 AM, 1h', now: '2026-09-20T09:29Z' },
	{ expected: 'Now, 1h left', now: '2026-09-20T09:30Z' },
	{ expected: 'Now, 30m left', now: '2026-09-20T10:00Z' },
	{ expected: 'Now, 1m left', now: '2026-09-20T10:29:40Z' },
])('shows a one-hour event as $expected at $now', ({ expected, now }) => {
	render(
		<UpcomingEvents
			{...createProps()}
			events={[
				createEvent({
					endTimestamp:
						Temporal.Instant.from('2026-09-20T10:30Z').epochMilliseconds,
					startTimestamp:
						Temporal.Instant.from('2026-09-20T09:30Z').epochMilliseconds,
					subject: '',
				}),
			]}
			now={Temporal.Instant.from(now).epochMilliseconds}
		/>,
	)

	expect(screen.getByRole('listitem')).toHaveTextContent(expected)
})

it('fades the end of the list only while there is more below', () => {
	const { container } = render(<UpcomingEvents {...createProps()} />)
	const scroller = container.querySelector('.overflow-y-auto')
	if (!scroller) throw new Error('The events must be able to scroll.')

	let contentHeight = 500
	Object.defineProperties(scroller, {
		clientHeight: { configurable: true, value: 300 },
		scrollHeight: { configurable: true, get: () => contentHeight },
	})
	act(() => notifyResize())
	expect(scroller.className).toContain('mask-[')

	contentHeight = 200
	act(() => notifyResize())
	expect(scroller.className).not.toContain('mask-[')
})

it('cannot be reached while another weather view is showing', () => {
	render(<UpcomingEvents {...createProps()} isVisible={false} />)

	expect(screen.getByText('Calendar event').closest('[inert]')).not.toBeNull()
})

it('replaces the placeholder with events once they have loaded', async () => {
	const props = createProps()
	const { rerender } = render(
		<UpcomingEvents {...props} events={[]} isLoading />,
	)
	expect(screen.getByTestId('pending-events')).toHaveTextContent('today')

	rerender(<UpcomingEvents {...props} />)
	expect(screen.getByText('Calendar event')).toBeInTheDocument()
	await waitFor(() => expect(screen.queryByTestId('pending-events')).toBeNull())
})

const createProps = () => ({
	accounts: [],
	events: [createEvent()],
	isVisible: true,
	locale: 'en-US',
	now: NOW,
})

const createEvent = (
	overrides: Partial<CalendarEvent> = {},
): CalendarEvent => ({
	accountId: 'account-1',
	description: null,
	endTimestamp: NOW + 3_600_000,
	icalUid: null,
	id: 'event-1',
	isAllDay: false,
	location: null,
	startTimestamp: NOW + 1_800_000,
	subject: 'Calendar event',
	webLink: null,
	...overrides,
})
