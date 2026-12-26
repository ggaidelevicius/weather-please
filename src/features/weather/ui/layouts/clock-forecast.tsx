import { clsx } from 'clsx'
import { motion } from 'framer-motion'

import type { ForecastLayoutProps } from './forecast-layout-types'

import { useCurrentMinute } from '../../../../shared/hooks/use-current-minute'
import { getDateTime } from '../../../../shared/lib/time'
import { WeatherGlyph } from '../weather-glyph'
import {
	BESIDE_EVENTS_CLASS_NAME,
	FORECAST_ENTRANCE,
	FORECAST_SURFACE_CLASS_NAME,
	ForecastDayBadge,
	ForecastDayName,
	ForecastTemperatures,
} from './forecast-day-parts'

export const ClockForecast = ({
	days,
	delay,
	events,
	identifier,
	locale,
	seasonalDaySettings,
	temperatureUnit,
}: Readonly<ForecastLayoutProps>) => {
	const now = getDateTime({ timestamp: useCurrentMinute() })

	return (
		<div
			className={clsx(
				'absolute inset-0 items-center px-4 py-6 sm:px-6',
				events.length > 0
					? [BESIDE_EVENTS_CLASS_NAME, 'max-lg:items-end max-lg:pb-20']
					: 'flex justify-center',
			)}
		>
			<motion.div
				{...FORECAST_ENTRANCE}
				className={clsx(
					'pointer-events-auto flex flex-col items-center gap-8 rounded-[22px] px-4 py-4.5 text-sm leading-4.75 text-white select-none lg:flex-row lg:gap-0 lg:pr-3 lg:pl-7',
					FORECAST_SURFACE_CLASS_NAME,
				)}
				transition={{ delay, duration: 0.6, ease: 'easeOut' }}
			>
				<div className="border-white/8 max-lg:text-center lg:border-r lg:pr-7">
					<time
						className="block text-[34px] leading-10 tracking-[-0.035em] whitespace-nowrap tabular-nums"
						dateTime={now.toPlainTime().toString({ smallestUnit: 'minute' })}
					>
						{now.toLocaleString(locale, {
							hour: 'numeric',
							minute: '2-digit',
						})}
					</time>
					<p className="whitespace-nowrap text-white/64">
						{now.toLocaleString(locale, {
							day: 'numeric',
							month: 'long',
							weekday: 'long',
						})}
					</p>
				</div>
				<ul className="flex flex-wrap justify-center gap-y-8 lg:pl-3">
					{days.map((day) => (
						<li
							className="relative flex min-w-14.5 flex-col items-center px-1.5"
							key={day.day}
						>
							<p className="font-medium whitespace-nowrap">
								<ForecastDayName
									day={day.day}
									identifier={identifier}
									locale={locale}
								/>
							</p>
							<WeatherGlyph className="my-0.75 size-7" code={day.description} />
							<ForecastTemperatures
								className="flex-col items-center"
								day={day}
								temperatureUnit={temperatureUnit}
							/>
							<ForecastDayBadge
								className="absolute -top-6.5 left-1/2 -translate-x-1/2 lg:-top-8"
								day={day.day}
								settings={seasonalDaySettings}
							/>
						</li>
					))}
				</ul>
			</motion.div>
		</div>
	)
}
