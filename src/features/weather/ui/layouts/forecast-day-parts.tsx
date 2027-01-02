import { clsx } from 'clsx'

import type { ForecastDay } from '../../model/forecast-day'
import type { SeasonalDaySettings } from '../seasonal-day-badge'

import { getDateTime } from '../../../../shared/lib/time'
import { TileIdentifier } from '../../../settings/model/tile-identifier'
import { TemperatureUnit } from '../../../settings/model/unit-system'
import { convertTemperature } from '../../model/detail-formatting'
import { hasWeather } from '../../model/forecast-day'
import { Awaited, PendingValue } from '../awaited'
import { SeasonalDayBadge, useSeasonalDay } from '../seasonal-day-badge'
import {
	ConditionDescription,
	MaximumTemperatureDescription,
	MinimumTemperatureDescription,
} from '../weather-descriptions'
import { WeatherGlyph } from '../weather-glyph'

// Centres the forecast on the screen until it would reach the calendar events on
// the right, and then only moves it as far as it needs to.
export const BESIDE_EVENTS_CLASS_NAME =
	'grid justify-items-center *:col-start-2 max-lg:grid-cols-[1fr_auto_1fr] lg:grid-cols-[minmax(0,1fr)_auto_minmax(20rem,1fr)]'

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
}: Readonly<ForecastDayNameProps>) => (
	<>
		<span aria-hidden>{getDayLabels({ day, identifier, locale }).shown}</span>
		<FullDate day={day} locale={locale} />
	</>
)

// Like the tiles, shows the other label while the pointer is over the nearest
// `group/day`. Both labels take up room, so nothing moves when they swap. Touch
// screens cannot hover, so they leave the other label out.
export const SwappingForecastDayName = ({
	day,
	identifier,
	isCentered = false,
	locale,
}: Readonly<ForecastDayNameProps & { isCentered?: boolean }>) => {
	const { hidden, shown } = getDayLabels({ day, identifier, locale })
	const labelClassName = clsx(
		'col-start-1 row-start-1 transition-[scale,opacity] duration-300',
		isCentered ? 'origin-center' : 'origin-left',
	)

	return (
		<>
			<span
				aria-hidden
				className={clsx(
					'grid',
					isCentered ? 'justify-items-center' : 'justify-items-start',
				)}
			>
				<span
					className={clsx(
						labelClassName,
						'delay-150 group-hover/day:scale-95 group-hover/day:opacity-0',
					)}
				>
					{shown}
				</span>
				<span
					className={clsx(
						labelClassName,
						'scale-95 opacity-0 group-hover/day:scale-100 group-hover/day:opacity-100 group-hover/day:delay-300 [@media(hover:none)]:hidden',
					)}
				>
					{hidden}
				</span>
			</span>
			<FullDate day={day} locale={locale} />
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

	return (
		<SeasonalDayBadge
			{...settings}
			className={className}
			date={getForecastDate(day)}
			event={event}
		/>
	)
}

export const ForecastTemperatures = ({
	className,
	day,
	temperatureUnit,
}: Readonly<{
	className?: string
	day: ForecastDay
	temperatureUnit: TemperatureUnit
}>) => (
	<Awaited
		className={clsx('flex tabular-nums', className)}
		placeholder={
			<>
				<PendingValue />
				<PendingValue className="justify-items-center text-(--muted-text,rgb(255_255_255/0.64))" />
			</>
		}
	>
		{hasWeather(day) ? (
			<>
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
			</>
		) : null}
	</Awaited>
)

export const ForecastGlyph = ({
	className,
	day,
}: Readonly<{ className: string; day: ForecastDay }>) => (
	<Awaited className={clsx('shrink-0', className)}>
		{hasWeather(day) ? (
			<WeatherGlyph className="size-full" code={day.description} />
		) : null}
	</Awaited>
)

type ForecastDayNameProps = {
	day: number
	identifier: TileIdentifier
	locale: string
}

const getDayLabels = ({
	day,
	identifier,
	locale,
}: Readonly<ForecastDayNameProps>) => {
	const date = getForecastDate(day)
	const weekday = date.toLocaleString(locale, { weekday: 'short' })
	const dayOfMonth = date.toLocaleString(locale, {
		day: 'numeric',
		month: 'short',
	})

	return identifier === TileIdentifier.Day
		? { hidden: dayOfMonth, shown: weekday }
		: { hidden: weekday, shown: dayOfMonth }
}

const FullDate = ({
	day,
	locale,
}: Readonly<Pick<ForecastDayNameProps, 'day' | 'locale'>>) => (
	<span className="sr-only">
		{getForecastDate(day).toLocaleString(locale, {
			day: 'numeric',
			month: 'long',
			weekday: 'long',
		})}
	</span>
)
