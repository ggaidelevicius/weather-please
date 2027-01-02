import { Trans } from '@lingui/react/macro'
import { clsx } from 'clsx'
import { motion } from 'framer-motion'
import { useState } from 'react'

import type { Data } from '../../model/types'
import type { ForecastLayoutProps } from './forecast-layout-types'

import { UnitSystem } from '../../../settings/model/unit-system'
import { convertWind } from '../../model/detail-formatting'
import { hasWeather } from '../../model/forecast-day'
import { Awaited, PendingValue } from '../awaited'
import { getConditionLabel } from '../weather-descriptions'
import {
	ForecastDayBadge,
	ForecastDayName,
	formatTemperature,
} from './forecast-day-parts'

export const CaptionForecast = ({
	days,
	fade,
	identifier,
	locale,
	location,
	seasonalDaySettings,
	temperatureUnit,
	unitSystem,
}: Readonly<ForecastLayoutProps>) => {
	const [selectedDay, setSelectedDay] = useState<null | number>(null)
	const activeDay = days.find(({ day }) => day === selectedDay) ?? days[0]
	if (!activeDay) return null

	return (
		<motion.div {...fade} className="absolute inset-0 overflow-hidden">
			<div className="absolute bottom-0 left-0 w-140 max-w-full px-6 pb-6 text-[15px] leading-5.75 text-white">
				<ul className="mb-1.5 flex flex-wrap items-center gap-x-4.5">
					{days.map(({ day }) => {
						const isActive = day === activeDay.day

						return (
							<li key={day}>
								<button
									aria-pressed={isActive}
									className={clsx(
										'pointer-events-auto h-8 cursor-pointer border-b-[1.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500',
										isActive
											? 'border-white/75 text-white'
											: 'border-transparent text-white/70 hover:text-white',
									)}
									onClick={() => setSelectedDay(day)}
									type="button"
								>
									<ForecastDayName
										day={day}
										identifier={identifier}
										locale={locale}
									/>
								</button>
							</li>
						)
					})}
					{/* Badges load late, so this stays last to avoid moving the days. */}
					<li>
						<ForecastDayBadge
							className="pointer-events-auto"
							day={activeDay.day}
							settings={seasonalDaySettings}
						/>
					</li>
				</ul>
				<div aria-live="polite" className="pointer-events-auto">
					<Awaited
						placeholder={
							<>
								<PendingValue className="justify-items-start" />
								<PendingValue className="justify-items-start text-white/70" />
							</>
						}
					>
						{hasWeather(activeDay) ? (
							<DaySummary
								day={activeDay}
								temperatureUnit={temperatureUnit}
								unitSystem={unitSystem}
							/>
						) : null}
					</Awaited>
				</div>
				{/* The name loads late, so its line keeps its place until then. */}
				<div className="pointer-events-auto mt-2.5 h-4 w-fit max-w-[calc(100%-3rem)] max-sm:mt-4">
					{location}
				</div>
			</div>
		</motion.div>
	)
}

// Kept apart from the text so that it can sit behind the settings button.
export const CaptionShadow = () => (
	<div
		aria-hidden
		className="absolute bottom-0 left-0 h-80 w-216"
		data-recedes
		style={{ backgroundImage: SHADOW_GRADIENT }}
	/>
)

const DaySummary = ({
	day,
	temperatureUnit,
	unitSystem,
}: Readonly<
	Pick<ForecastLayoutProps, 'temperatureUnit' | 'unitSystem'> & {
		day: Data[number]
	}
>) => {
	const highTemperature = formatTemperature({
		temperature: day.max,
		temperatureUnit,
	})
	const lowTemperature = formatTemperature({
		temperature: day.min,
		temperatureUnit,
	})
	const rainChance = Math.round(day.rain)
	const windSpeed = Math.round(
		convertWind({
			usesMetricUnits: unitSystem === UnitSystem.Metric,
			wind: day.wind,
		}),
	)

	return (
		<>
			<p className="first-letter:uppercase">
				<Trans>
					{getConditionLabel(day.description)}, with a high of {highTemperature}{' '}
					and a low of {lowTemperature}.
				</Trans>
			</p>
			<p className="text-white/70">
				{unitSystem === UnitSystem.Metric ? (
					<Trans>
						{rainChance}% chance of precipitation, and {windSpeed} km/h wind.
					</Trans>
				) : (
					<Trans>
						{rainChance}% chance of precipitation, and {windSpeed} mph wind.
					</Trans>
				)}
			</p>
		</>
	)
}

// Eased stops, so the shadow has no visible edge on a bright scene.
const SHADOW_GRADIENT =
	'radial-gradient(ellipse 100% 100% at 0% 100%, rgb(10 11 14 / 0.88) 0%, rgb(10 11 14 / 0.84) 30%, rgb(10 11 14 / 0.62) 50%, rgb(10 11 14 / 0.3) 70%, rgb(10 11 14 / 0.09) 87%, transparent 100%)'
