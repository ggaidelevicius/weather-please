import { clsx } from 'clsx'
import { motion } from 'framer-motion'

import type { ForecastLayoutProps } from './forecast-layout-types'

import { LAYOUT_FADE } from '../../../../shared/ui/layout-fade'
import { WeatherGlyph } from '../weather-glyph'
import {
	BESIDE_EVENTS_CLASS_NAME,
	FORECAST_SURFACE_CLASS_NAME,
	ForecastDayBadge,
	ForecastTemperatures,
	SwappingForecastDayName,
} from './forecast-day-parts'

export const DockForecast = ({
	days,
	events,
	identifier,
	locale,
	seasonalDaySettings,
	temperatureUnit,
}: Readonly<ForecastLayoutProps>) => (
	<div
		className={clsx(
			'absolute inset-x-0 bottom-0 px-4 pb-6 sm:px-6',
			events.length > 0
				? [
						BESIDE_EVENTS_CLASS_NAME,
						days.length <= 6 ? 'max-2xl:pb-18' : 'pb-18',
					]
				: ['flex justify-center', getCornerClearance(days.length)],
		)}
	>
		<div className="pointer-events-auto relative">
			{/* A fade around the panel would stop it blurring the scene, so the panel
			and its contents each have their own. */}
			<motion.div
				{...LAYOUT_FADE}
				className={clsx(
					'absolute inset-0 rounded-[18px]',
					FORECAST_SURFACE_CLASS_NAME,
				)}
			/>
			<motion.ul
				{...LAYOUT_FADE}
				className={clsx(
					'grid gap-y-5.5 px-2 py-2.25 text-[13.5px] leading-4.5 text-white select-none',
					getColumns(days.length),
				)}
			>
				{days.map((day) => (
					<li
						className={clsx(
							'group/day relative flex items-center gap-1.5 border-white/8 px-2 sm:gap-2.25 sm:px-3.5',
							days.length <= 5
								? 'sm:not-first:border-l'
								: days.length <= 7
									? 'xl:not-first:border-l'
									: '2xl:not-first:border-l',
						)}
						key={day.day}
					>
						<WeatherGlyph className="size-7.5" code={day.description} />
						<div className="min-w-14">
							<p className="font-medium whitespace-nowrap">
								<SwappingForecastDayName
									day={day.day}
									identifier={identifier}
									locale={locale}
								/>
							</p>
							<ForecastTemperatures
								className="gap-1.5"
								day={day}
								temperatureUnit={temperatureUnit}
							/>
						</div>
						<ForecastDayBadge
							className="absolute -top-5.5 right-2 sm:right-3.5"
							day={day.day}
							settings={seasonalDaySettings}
						/>
					</li>
				))}
			</motion.ul>
		</div>
	</div>
)

// Longer forecasts wrap into even rows until there is room for a single one.
const getColumns = (dayCount: number): string => {
	if (dayCount <= 3) return 'grid-flow-col'
	if (dayCount <= 5) return 'max-sm:grid-cols-3 sm:grid-flow-col'
	if (dayCount <= 7)
		return 'max-sm:grid-cols-3 max-xl:grid-cols-5 xl:grid-flow-col'
	return 'max-sm:grid-cols-3 max-2xl:grid-cols-5 2xl:grid-flow-col'
}

// The location and settings buttons sit in the bottom corners, so the dock
// moves above them on screens where it would reach that far.
const getCornerClearance = (dayCount: number): string => {
	if (dayCount <= 4) return 'max-lg:pb-18'
	if (dayCount <= 6) return 'max-xl:pb-18'
	return 'max-2xl:pb-18'
}
