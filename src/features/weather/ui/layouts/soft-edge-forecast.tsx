import { clsx } from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'

import type { ForecastLayoutProps } from './forecast-layout-types'

import { useCurrentMinute } from '../../../../shared/hooks/use-current-minute'
import { getDateTime } from '../../../../shared/lib/time'
import { BlurredMargin } from '../../../../shared/ui/blurred-margin'
import { ContainedScroller } from '../../../../shared/ui/contained-scroller'
import { CalendarAgenda } from '../../../integrations/ui/calendar-agenda'
import {
	ForecastDayBadge,
	ForecastGlyph,
	ForecastTemperatures,
	SwappingForecastDayName,
} from './forecast-day-parts'

export const SoftEdgeForecast = ({
	accounts,
	days,
	events,
	fade,
	identifier,
	isLoadingEvents,
	locale,
	location,
	seasonalDaySettings,
	temperatureUnit,
}: Readonly<ForecastLayoutProps>) => {
	const now = useCurrentMinute()
	const today = getDateTime({ timestamp: now }).toPlainDate()

	return (
		<motion.div
			{...fade}
			className={clsx(
				// The padding is the same on every side. The top also clears the weather
				// alerts in the corner whenever there are any.
				'absolute inset-x-0 top-[36vh] bottom-0 flex flex-col gap-6 px-6 pb-6 lg:top-0 lg:right-auto lg:w-76 lg:pt-6 lg:in-[body:has([data-weather-alerts])]:pt-21',
				// Muted text is lighter here than on the solid panels, because a bright
				// scene still glows through the blur.
				'text-sm leading-4.75 text-white/94 [--location-text:rgb(255_255_255/0.72)] [--muted-text:rgb(255_255_255/0.84)]',
			)}
		>
			{/* Phones scroll the whole column. Wider screens keep the forecast in view
			and scroll only the calendar. */}
			<ContainedScroller
				className="flex-1"
				contentClassName="flex flex-col gap-6 lg:h-full"
			>
				<header className="shrink-0">
					<p className="font-medium first-letter:uppercase">
						{today.toLocaleString(locale, { weekday: 'long' })}
					</p>
					<p className="text-(--muted-text)">
						{today.toLocaleString(locale, { day: 'numeric', month: 'long' })}
					</p>
				</header>
				<AnimatePresence initial={false}>
					{events.length > 0 || isLoadingEvents ? (
						<ContainedScroller
							className="order-2 max-lg:overflow-visible lg:order-1 lg:flex-1"
							key="events"
						>
							<CalendarAgenda
								accounts={accounts}
								events={events}
								isLoading={isLoadingEvents}
								locale={locale}
								now={now}
							/>
						</ContainedScroller>
					) : null}
				</AnimatePresence>
				{/* The shared columns line the event icons up after the longest name. */}
				<ul className="order-1 grid shrink-0 grid-cols-[max-content_1fr_1.75rem_4.25rem] lg:order-2 lg:mt-auto">
					{days.map((day) => (
						<li
							className="group/day col-span-full grid h-9 grid-cols-subgrid items-center"
							key={day.day}
						>
							<DayWeather
								day={day}
								identifier={identifier}
								locale={locale}
								seasonalDaySettings={seasonalDaySettings}
								temperatureUnit={temperatureUnit}
							/>
						</li>
					))}
				</ul>
			</ContainedScroller>
			<div className="pointer-events-auto h-4 w-fit max-w-[calc(100%-3rem)] shrink-0">
				{location}
			</div>
		</motion.div>
	)
}

// Set `--edge-scale` to shrink it to fit a miniature of the app.
export const SoftEdgeMargin = ({
	isVisible,
}: Readonly<{ isVisible: boolean }>) => (
	<BlurredMargin
		className="inset-0 z-1 [--edge-direction:to_top] [--edge-size:26cqh] [--edge-start:60cqh] [--trim-top:1] lg:[--edge-direction:to_right] lg:[--edge-size:calc(600px*var(--edge-scale,1))] lg:[--edge-start:calc(280px*var(--edge-scale,1))] lg:[--trim-right:1] lg:[--trim-top:0]"
		isVisible={isVisible}
	/>
)

const DayWeather = ({
	day,
	identifier,
	locale,
	seasonalDaySettings,
	temperatureUnit,
}: Readonly<
	Pick<
		ForecastLayoutProps,
		'identifier' | 'locale' | 'seasonalDaySettings' | 'temperatureUnit'
	> & { day: ForecastLayoutProps['days'][number] }
>) => (
	<>
		<div className="font-medium whitespace-nowrap">
			<SwappingForecastDayName
				day={day.day}
				identifier={identifier}
				locale={locale}
			/>
		</div>
		<div className="pl-2">
			<ForecastDayBadge
				className="pointer-events-auto w-fit"
				day={day.day}
				settings={seasonalDaySettings}
			/>
		</div>
		<ForecastGlyph className="size-7" day={day} />
		<ForecastTemperatures
			className="justify-end gap-2"
			day={day}
			temperatureUnit={temperatureUnit}
		/>
	</>
)
