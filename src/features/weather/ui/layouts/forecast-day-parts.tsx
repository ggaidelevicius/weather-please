import { clsx } from 'clsx'

import type { Data } from '../../model/types'
import type { SeasonalDaySettings } from '../seasonal-day-badge'

import { getDateTime } from '../../../../shared/lib/time'
import { TileIdentifier } from '../../../settings/model/tile-identifier'
import { TemperatureUnit } from '../../../settings/model/unit-system'
import { convertTemperature } from '../../model/detail-formatting'
import { SeasonalDayBadge, useSeasonalDay } from '../seasonal-day-badge'
import {
	ConditionDescription,
	MaximumTemperatureDescription,
	MinimumTemperatureDescription,
} from '../weather-descriptions'

export const FORECAST_SURFACE_CLASS_NAME =
	'bg-[rgb(30_31_36/0.82)] ring-1 ring-white/7 ring-inset backdrop-blur-[36px]'

// Centres the forecast on the screen until it would reach the calendar events on
// the right, and then only moves it as far as it needs to.
export const BESIDE_EVENTS_CLASS_NAME =
	'grid justify-items-center *:col-start-2 max-lg:grid-cols-[1fr_auto_1fr] lg:grid-cols-[minmax(0,1fr)_auto_minmax(20rem,1fr)]'

export const FORECAST_ENTRANCE = {
	animate: { opacity: 1, y: 0 },
	initial: { opacity: 0, y: 8 },
} as const

export const getForecastDate = (day: number): Temporal.PlainDate =>
	getDateTime({ timestamp: day * 1000 }).toPlainDate()

export const formatTemperature = ({
	temperature,
	temperatureUnit,
}: Readonly<{
	temperature: number
	temperatureUnit: TemperatureUnit
}>): string =>
	`${Math.round(
		convertTemperature({
			temperature,
			usesMetricTemperature: temperatureUnit === TemperatureUnit.Celsius,
		}),
	)}°`

export const ForecastDayName = ({
	day,
	identifier,
	locale,
}: Readonly<{ day: number; identifier: TileIdentifier; locale: string }>) => {
	const date = getForecastDate(day)

	return (
		<>
			<span aria-hidden>
				{date.toLocaleString(
					locale,
					identifier === TileIdentifier.Day
						? { weekday: 'short' }
						: { day: 'numeric', month: 'short' },
				)}
			</span>
			<span className="sr-only">
				{date.toLocaleString(locale, {
					day: 'numeric',
					month: 'long',
					weekday: 'long',
				})}
			</span>
		</>
	)
}

export const ForecastDayBadge = ({
	className,
	day,
	settings,
}: Readonly<{
	className?: string
	day: number
	settings: SeasonalDaySettings
}>) => {
	const event = useSeasonalDay({ ...settings, day })
	if (!event) return null

	return (
		<div className={className}>
			<SeasonalDayBadge
				{...settings}
				date={getForecastDate(day)}
				event={event}
			/>
		</div>
	)
}

export const ForecastTemperatures = ({
	className,
	day,
	temperatureUnit,
}: Readonly<{
	className?: string
	day: Data[number]
	temperatureUnit: TemperatureUnit
}>) => (
	<div className={clsx('flex tabular-nums', className)}>
		<span aria-hidden>
			{formatTemperature({ temperature: day.max, temperatureUnit })}
		</span>
		<span aria-hidden className="text-(--muted-text,rgb(255_255_255/0.64))">
			{formatTemperature({ temperature: day.min, temperatureUnit })}
		</span>
		<span className="sr-only">
			<MaximumTemperatureDescription
				temperature={day.max}
				temperatureUnit={temperatureUnit}
			/>{' '}
			<MinimumTemperatureDescription
				temperature={day.min}
				temperatureUnit={temperatureUnit}
			/>{' '}
			<ConditionDescription code={day.description} />
		</span>
	</div>
)
