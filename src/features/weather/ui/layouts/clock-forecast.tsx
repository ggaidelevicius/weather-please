import { clsx } from 'clsx'
import { motion } from 'framer-motion'

import type { ForecastLayoutProps } from './forecast-layout-types'

import { useCurrentMinute } from '../../../../shared/hooks/use-current-minute'
import { getDateTime } from '../../../../shared/lib/time'
import { LAYOUT_FADE } from '../../../../shared/ui/layout-fade'
import { WeatherGlyph } from '../weather-glyph'
import {
	BESIDE_EVENTS_CLASS_NAME,
	FORECAST_SURFACE_CLASS_NAME,
	ForecastDayBadge,
	ForecastTemperatures,
	SwappingForecastDayName,
} from './forecast-day-parts'

export const ClockForecast = ({
	days,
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
			<div className="pointer-events-auto relative flex flex-col items-center gap-8 px-4 py-4.5 text-sm leading-4.75 text-white select-none lg:flex-row lg:gap-0 lg:pr-3 lg:pl-7">
				{/* A fade around the panel would stop it blurring the scene, so the panel
				and its contents each have their own. */}
				<motion.div
					{...LAYOUT_FADE}
					className={clsx(
						'absolute inset-0 rounded-[22px]',
						FORECAST_SURFACE_CLASS_NAME,
					)}
				/>
				<motion.div
					{...LAYOUT_FADE}
					className="relative border-white/8 max-lg:text-center lg:border-r lg:pr-7"
				>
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
				</motion.div>
				<motion.ul
					{...LAYOUT_FADE}
					className="flex flex-wrap justify-center gap-y-8 lg:pl-3"
				>
					{days.map((day) => (
						<li
							className="group/day relative flex min-w-14.5 flex-col items-center px-1.5"
							key={day.day}
						>
							<p className="font-medium whitespace-nowrap">
								<SwappingForecastDayName
									day={day.day}
									identifier={identifier}
									isCentered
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
				</motion.ul>
			</div>
		</div>
	)
}
