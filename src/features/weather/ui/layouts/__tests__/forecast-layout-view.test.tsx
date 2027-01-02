import type { ComponentProps, ReactNode } from 'react'

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type { CalendarEvent } from '../../../../integrations/model/calendar-event'

import { Hemisphere } from '../../../../seasonal-events/core/types'
import { DashboardLayout } from '../../../../settings/model/dashboard-layout'
import { TileIdentifier } from '../../../../settings/model/tile-identifier'
import {
	TemperatureUnit,
	UnitSystem,
} from '../../../../settings/model/unit-system'
import { ForecastLayoutView } from '../forecast-layout-view'

vi.mock('@lingui/react', () => ({
	useLingui: () => ({ i18n: { _: ({ id }: { id: string }) => id } }),
}))

vi.mock('@lingui/react/macro', () => ({
	Trans: ({ children }: { children: ReactNode }) => children,
}))

const FRIDAY = Temporal.Instant.from('2026-12-25T10:24:30Z').epochMilliseconds

beforeEach(() => {
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect = vi.fn()
			observe = vi.fn()
		},
	)
	vi.useFakeTimers({ now: FRIDAY })
	vi.spyOn(Temporal.Now, 'timeZoneId').mockReturnValue('UTC')
})

afterEach(() => {
	cleanup()
	vi.useRealTimers()
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

it.each([DashboardLayout.Clock, DashboardLayout.Dock] as const)(
	'shows every day in the %s layout, in the chosen temperature unit',
	(layout) => {
		render(
			<ForecastLayoutView
				{...createProps()}
				layout={layout}
				temperatureUnit={TemperatureUnit.Fahrenheit}
			/>,
		)

		expect(screen.getAllByRole('listitem')).toHaveLength(2)
		expect(screen.getByText('Fri')).toBeInTheDocument()
		expect(screen.getByText('77°')).toBeInTheDocument()
		expect(screen.getByText('59°')).toBeInTheDocument()
	},
)

it.each([DashboardLayout.Clock, DashboardLayout.Dock] as const)(
	'never fades the glass of the %s, or anything around it',
	(layout) => {
		const { container } = render(
			<ForecastLayoutView {...createProps()} layout={layout} />,
		)
		const glass = container.querySelector('[data-recedes-glass]')
		expect(glass).not.toBeNull()
		expect(screen.getByText('Fri').closest('ul')?.style.opacity).not.toBe('')
		for (
			let element = glass;
			element instanceof HTMLElement;
			element = element.parentElement
		) {
			expect(element.style.opacity).toBe('')
		}
	},
)

it('lists upcoming events beside the forecast in the soft edge layout', () => {
	render(
		<ForecastLayoutView
			{...createProps()}
			events={[
				createEvent({ hoursFromNow: 2, subject: 'Team lunch' }),
				createEvent({
					hoursFromNow: 24,
					location: 'Meeting room 3',
					subject: 'Planning',
				}),
			]}
			layout={DashboardLayout.SoftEdge}
		/>,
	)

	expect(screen.getByText('25°')).toBeInTheDocument()
	expect(screen.getByText('Team lunch')).toBeInTheDocument()
	expect(screen.queryByText('Meeting room 3')).toBeNull()

	fireEvent.click(screen.getByRole('button', { name: /Planning/ }))
	expect(screen.getByText('Meeting room 3')).toBeInTheDocument()
})

it('keeps events that fall after the last forecast day', () => {
	const { container } = render(
		<ForecastLayoutView
			{...createProps()}
			events={[
				createEvent({ hoursFromNow: 24, subject: 'Planning' }),
				createEvent({ hoursFromNow: 72, subject: 'Flight home' }),
			]}
			layout={DashboardLayout.SoftEdge}
		/>,
	)

	expect(container).toHaveTextContent(/tomorrow.*Planning.*Monday.*Flight home/)
})

it.each([
	DashboardLayout.Clock,
	DashboardLayout.Dock,
	DashboardLayout.SoftEdge,
] as const)(
	'shows the chosen label in the %s layout and swaps it for the other on hover',
	(layout) => {
		const props = createProps()
		const { rerender } = render(
			<ForecastLayoutView {...props} layout={layout} />,
		)
		const expectSwap = ({ hidden, shown }: Record<string, string>) => {
			expect(screen.getByText(shown)).toHaveClass('group-hover/day:opacity-0')
			expect(screen.getByText(shown)).not.toHaveClass('opacity-0')
			expect(screen.getByText(hidden)).toHaveClass(
				'opacity-0',
				'group-hover/day:opacity-100',
			)
			expect(screen.getByText(shown).closest('li')).toHaveClass('group/day')
		}
		expectSwap({ hidden: 'Dec 25', shown: 'Fri' })

		rerender(
			<ForecastLayoutView
				{...props}
				identifier={TileIdentifier.Date}
				layout={layout}
			/>,
		)
		expectSwap({ hidden: 'Fri', shown: 'Dec 25' })
	},
)

it('keeps one label for each day in the caption layout, where they are clicked', () => {
	render(
		<ForecastLayoutView {...createProps()} layout={DashboardLayout.Caption} />,
	)

	expect(screen.getByText('Fri')).toBeInTheDocument()
	expect(screen.queryByText('Dec 25')).toBeNull()
})

it('advances the clock as each minute begins', () => {
	render(
		<ForecastLayoutView {...createProps()} layout={DashboardLayout.Clock} />,
	)

	expect(screen.getByText(/^10:24/)).toBeInTheDocument()
	act(() => vi.advanceTimersByTime(29_000))
	expect(screen.getByText(/^10:24/)).toBeInTheDocument()
	act(() => vi.advanceTimersByTime(1_000))
	expect(screen.getByText(/^10:25/)).toBeInTheDocument()
	act(() => vi.advanceTimersByTime(60_000))
	expect(screen.getByText(/^10:26/)).toBeInTheDocument()
})

it('describes the selected day in the caption layout', () => {
	const props = createProps()
	const { container, rerender } = render(
		<ForecastLayoutView
			{...props}
			layout={DashboardLayout.Caption}
			unitSystem={UnitSystem.Imperial}
		/>,
	)

	expect(container).toHaveTextContent('with a high of 25° and a low of 15°')
	expect(container).toHaveTextContent('10 mph wind')

	fireEvent.click(screen.getByRole('button', { name: /Saturday/ }))
	expect(container).toHaveTextContent('with a high of 30° and a low of 20°')
	expect(screen.getByRole('button', { name: /Saturday/ })).toHaveAttribute(
		'aria-pressed',
		'true',
	)

	// Asking for fewer days can remove the selected one.
	rerender(
		<ForecastLayoutView
			{...props}
			days={props.days.slice(0, 1)}
			layout={DashboardLayout.Caption}
		/>,
	)
	expect(container).toHaveTextContent('with a high of 25° and a low of 15°')
})

const WAITING_LAYOUTS = [
	DashboardLayout.Caption,
	DashboardLayout.Clock,
	DashboardLayout.Dock,
	DashboardLayout.SoftEdge,
] as const

it.each(WAITING_LAYOUTS)(
	'shows the days in the %s layout before their weather, which then arrives in place',
	(layout) => {
		const props = createProps()
		const { container, rerender } = render(
			<ForecastLayoutView
				{...props}
				days={props.days.map(({ day }) => ({ day }))}
				layout={layout}
			/>,
		)
		const day = screen.getByText('Fri')
		expect(screen.getAllByText('–').length).toBeGreaterThan(0)
		expect(container).not.toHaveTextContent('25°')

		rerender(<ForecastLayoutView {...props} layout={layout} />)
		expect(screen.getByText('Fri')).toBe(day)
		expect(container).toHaveTextContent('25°')
		expect(screen.queryByText('–')).toBeNull()
	},
)

it('holds a place for events in the soft edge layout only while they load', () => {
	const props = createProps()
	const { rerender } = render(
		<ForecastLayoutView {...props} layout={DashboardLayout.SoftEdge} />,
	)
	expect(screen.queryByTestId('pending-events')).toBeNull()

	rerender(
		<ForecastLayoutView
			{...props}
			isLoadingEvents
			layout={DashboardLayout.SoftEdge}
		/>,
	)
	expect(screen.getByTestId('pending-events')).toHaveTextContent('today')
})

const createEvent = ({
	hoursFromNow,
	location = null,
	subject,
}: {
	hoursFromNow: number
	location?: null | string
	subject: string
}): CalendarEvent => {
	const startTimestamp = FRIDAY + hoursFromNow * 3_600_000

	return {
		accountId: 'work',
		description: null,
		endTimestamp: startTimestamp + 3_600_000,
		icalUid: null,
		id: subject,
		isAllDay: false,
		location,
		startTimestamp,
		subject,
		webLink: null,
	}
}

const createProps = (): Omit<
	ComponentProps<typeof ForecastLayoutView>,
	'layout'
> => ({
	accounts: [],
	days: [
		{
			day: FRIDAY / 1000,
			description: 0,
			max: 25,
			min: 15,
			rain: 5,
			uv: 3,
			wind: 16,
		},
		{
			day: FRIDAY / 1000 + 86_400,
			description: 61,
			max: 30,
			min: 20,
			rain: 80,
			uv: 6,
			wind: 32,
		},
	],
	events: [],
	identifier: TileIdentifier.Day,
	isVisible: true,
	locale: 'en',
	seasonalDaySettings: {
		hemisphere: Hemisphere.Northern,
		isSeasonalEventBackgroundEnabled: () => true,
		isSeasonalEventEnabled: () => true,
		onToggleSeasonalEvent: vi.fn(),
		onToggleSeasonalEventBackground: vi.fn(),
		showSeasonalEvents: false,
	},
	temperatureUnit: TemperatureUnit.Celsius,
	unitSystem: UnitSystem.Metric,
})
