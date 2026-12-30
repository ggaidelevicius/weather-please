'use client'

import { IconTemperature } from '@tabler/icons-react'

import type { HeroHourlyForecast } from '../model/hero-forecast'

import {
	getChartScale,
	getScaleLabels,
} from '../../weather/model/chart-geometry'
import { getTemperatureAccentColor } from '../../weather/model/temperature-colour'
import { ChartFrame, LineChart } from '../../weather/ui/charts/chart'
import { Metric } from '../../weather/ui/details/detail-shell'
import detailBackground from '../images/detail-background.webp'
import { ArtFrame } from './art-frame'
import { LandingI18nProvider } from './landing-i18n-provider'

export const HourlyDetailVisual = ({
	hourly,
}: Readonly<{ hourly: HeroHourlyForecast }>) => (
	<LandingI18nProvider>
		<HourlyDetailChart hourly={hourly} />
	</LandingI18nProvider>
)

// Perth's next 24 hours, fetched with the hero forecast.
const HourlyDetailChart = ({
	hourly: { apparentTemperatures, labels, temperatures, times },
}: Readonly<{ hourly: HeroHourlyForecast }>) => {
	const scale = getChartScale(temperatures)
	const accentColor = getTemperatureAccentColor(temperatures[0] ?? 0)

	return (
		<ArtFrame
			className="p-4 sm:p-10"
			picture={detailBackground}
			// The dark side of the sky keeps the chart's labels clear on phones.
			pictureClassName="max-sm:object-right"
		>
			{/* Dark enough for the chart's own colours to stay readable. */}
			<div
				aria-hidden
				className="pointer-events-none w-full rounded-3xl bg-[rgb(30_31_36/0.7)] p-6 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1),inset_0_1px_0_0_rgb(255_255_255/0.24),0_12px_40px_rgb(0_0_0/0.24)] backdrop-blur-[36px] backdrop-saturate-135 sm:p-8"
			>
				<div className="flex items-center gap-3">
					<span style={{ color: accentColor }}>
						<IconTemperature size={22} />
					</span>
					<div>
						<p className="text-xs font-semibold tracking-[0.18em] text-dark-300 uppercase">
							Next 24 hours
						</p>
						<p className="text-3xl font-bold text-white">Temperature</p>
					</div>
				</div>
				<div className="mt-6 grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_10rem]">
					<ChartFrame
						endLabel={labels.end}
						leftLabels={getScaleLabels({ scale, unitLabel: '°C' })}
						middleLabel={labels.middle}
						startLabel={labels.start}
					>
						<LineChart
							accentClassName=""
							accentStyle={{ stroke: accentColor }}
							points={temperatures}
							primarySeriesId="temperature"
							primarySeriesLabel="Temperature"
							primaryValueFormatter={(value) => `${Math.round(value)}°C`}
							scale={scale}
							times={times}
						/>
					</ChartFrame>
					<div className="grid">
						<Metric
							accentStyle={{ color: accentColor }}
							icon={<IconTemperature size={18} />}
							label="Temperature now"
							value={`${Math.round(temperatures[0] ?? 0)}°C`}
						/>
						<Metric
							icon={<IconTemperature size={18} />}
							label="Feels like now"
							value={`${Math.round(apparentTemperatures[0] ?? 0)}°C`}
						/>
					</div>
				</div>
			</div>
		</ArtFrame>
	)
}
