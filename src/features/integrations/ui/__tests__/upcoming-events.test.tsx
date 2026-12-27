import type { ReactNode } from 'react'

import { act, fireEvent, render, screen } from '@testing-library/react'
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
		screen.getByRole('link', { name: 'View source event' }),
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
