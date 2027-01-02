import { act, cleanup, render, screen } from '@testing-library/react'
import { useReducedMotion } from 'framer-motion'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { CalendarEvent } from '../../../integrations/model/calendar-event'
import type { ForecastLayoutProps } from '../../../weather/ui/layouts/forecast-layout-types'

import { HERO_TAB_OPEN_DELAY_MS, HeroNewTab } from '../hero-new-tab'

vi.mock('framer-motion', async (importOriginal) => ({
	...(await importOriginal<typeof import('framer-motion')>()),
	useReducedMotion: vi.fn(() => false),
}))

vi.mock('../../../integrations/ui/event-agenda', () => ({
	EventAgenda: ({ events }: Readonly<{ events: CalendarEvent[] }>) =>
		events.map(({ id, subject }) => <p key={id}>{subject}</p>),
}))

vi.mock('../hero-background', () => ({ HeroBackground: () => null }))

vi.mock('../../../weather/ui/layouts/clock-forecast', () => ({
	ClockForecast: ({
		days,
		events,
	}: Pick<ForecastLayoutProps, 'days' | 'events'>) => (
		<div data-events={events.length} data-testid="forecast">
			{days.map((day) => (
				<span key={day.day}>
					{Temporal.Instant.fromEpochMilliseconds(day.day * 1000)
						.toZonedDateTimeISO(Temporal.Now.timeZoneId())
						.toPlainDateTime()
						.toString({ smallestUnit: 'minute' })}{' '}
					{'max' in day ? day.max : null}
				</span>
			))}
		</div>
	),
}))

const forecast = [
	{ day: 1, description: 2, max: 21, min: 11, rain: 10, uv: 6, wind: 14 },
	{ day: 2, description: 1, max: 24, min: 13, rain: 0, uv: 7, wind: 11 },
	{ day: 3, description: 51, max: 17, min: 10, rain: 70, uv: 3, wind: 22 },
]

beforeEach(() => {
	vi.useFakeTimers()
	vi.setSystemTime(new Date(2026, 9, 19, 9))
	vi.mocked(useReducedMotion).mockReturnValue(false)
})

afterEach(() => {
	cleanup()
	vi.restoreAllMocks()
	vi.useRealTimers()
})

describe('HeroNewTab', () => {
	it('opens the new tab when the cursor presses the new tab button', () => {
		render(<HeroNewTab forecast={forecast} />)
		const frame = screen.getByRole('img', { name: /new browser tab/i })

		act(() => {
			vi.advanceTimersToNextFrame()
		})
		expect(frame).toHaveAttribute('data-hero-new-tab', 'playing')
		expect(screen.queryByTestId('forecast')).not.toBeInTheDocument()

		act(() => {
			vi.advanceTimersByTime(HERO_TAB_OPEN_DELAY_MS)
		})
		expect(frame).toHaveAttribute('data-hero-new-tab', 'open')
		expect(screen.getByTestId('forecast')).toHaveAttribute('data-events', '4')
	})

	it('plays from the start when a background tab is finally shown', () => {
		let showTab: FrameRequestCallback = () => {}
		vi.spyOn(window, 'requestAnimationFrame').mockImplementationOnce(
			(callback) => {
				showTab = callback
				return 1
			},
		)
		render(<HeroNewTab forecast={forecast} />)
		const frame = screen.getByRole('img', { name: /new browser tab/i })

		// Timers run in a background tab, but frames wait until it is shown.
		act(() => {
			vi.advanceTimersByTime(HERO_TAB_OPEN_DELAY_MS * 2)
		})
		expect(frame).toHaveAttribute('data-hero-new-tab', 'idle')

		act(() => showTab(0))
		expect(frame).toHaveAttribute('data-hero-new-tab', 'playing')
		act(() => {
			vi.advanceTimersByTime(HERO_TAB_OPEN_DELAY_MS)
		})
		expect(frame).toHaveAttribute('data-hero-new-tab', 'open')
	})

	it("counts the days from the visitor's own date", () => {
		vi.mocked(useReducedMotion).mockReturnValue(true)
		render(<HeroNewTab forecast={forecast} />)

		act(() => {
			vi.advanceTimersToNextFrame()
		})

		expect(
			[...screen.getByTestId('forecast').children].map(
				(day) => day.textContent,
			),
		).toEqual([
			'2026-10-19T00:00 21',
			'2026-10-20T00:00 24',
			'2026-10-21T00:00 17',
		])
	})

	it('skips the cursor and opens straight away with reduced motion', () => {
		vi.mocked(useReducedMotion).mockReturnValue(true)
		render(<HeroNewTab forecast={forecast} />)

		act(() => {
			vi.advanceTimersToNextFrame()
		})

		expect(screen.getByRole('img')).toHaveAttribute('data-hero-new-tab', 'open')
		expect(screen.getByTestId('forecast')).toHaveAttribute('data-events', '4')
		expect(screen.getByText('Dentist appointment')).toBeInTheDocument()
	})
})
