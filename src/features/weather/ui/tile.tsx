import type { Icon as TablerIcon } from '@tabler/icons-react'
import type { StaticImageData } from 'next/image'
import type { ReactNode } from 'react'

import { Trans } from '@lingui/react/macro'
import { IconCloudRain, IconUvIndex, IconWind } from '@tabler/icons-react'
import {
	animate,
	motion,
	useMotionTemplate,
	useMotionValue,
} from 'framer-motion'
import Image from 'next/image'
import { useEffect } from 'react'

import type { SeasonalEventId } from '../../seasonal-events/core/types'
import type { ForecastDay } from '../model/forecast-day'
import type { Data } from '../model/types'
import type { SeasonalDaySettings } from './seasonal-day-badge'

import { getDateTime } from '../../../shared/lib/time'
import { Hemisphere } from '../../seasonal-events/core/types'
import { TileIdentifier } from '../../settings/model/tile-identifier'
import { TemperatureUnit, UnitSystem } from '../../settings/model/unit-system'
import {
	BrokenClouds,
	ClearSky,
	FewClouds,
	LightDrizzle,
	LightRain,
	Mist,
	OvercastClouds,
	ShowerDrizzle,
	ShowerRain,
	Snow,
	Thunderstorm,
} from '../images/weather-icons'
import { convertTemperature } from '../model/detail-formatting'
import { hasWeather } from '../model/forecast-day'
import { Awaited, PendingValue } from './awaited'
import { SeasonalDayBadge, useSeasonalDay } from './seasonal-day-badge'
import {
	ConditionDescription,
	getConditionLabel,
	MaximumTemperatureDescription,
	MinimumTemperatureDescription,
} from './weather-descriptions'

const iconMap: Record<number, StaticImageData> = {
	0: ClearSky,
	1: FewClouds,
	2: OvercastClouds,
	3: BrokenClouds,
	45: FewClouds, // though this should be fog/mist, fog appears way too often and is not at all accurate
	48: Mist,
	51: LightDrizzle,
	53: ShowerDrizzle,
	55: ShowerDrizzle,
	56: ShowerDrizzle,
	57: ShowerDrizzle,
	61: LightRain,
	63: ShowerRain,
	65: ShowerRain,
	66: LightRain,
	67: ShowerRain,
	71: Snow,
	73: Snow,
	75: Snow,
	77: Snow,
	80: ShowerRain,
	81: ShowerRain,
	82: ShowerRain,
	85: Snow,
	86: Snow,
	95: Thunderstorm,
	96: Thunderstorm,
	99: Thunderstorm,
}

const days = [
	<Trans key="sunday">Sunday</Trans>,
	<Trans key="monday">Monday</Trans>,
	<Trans key="tuesday">Tuesday</Trans>,
	<Trans key="wednesday">Wednesday</Trans>,
	<Trans key="thursday">Thursday</Trans>,
	<Trans key="friday">Friday</Trans>,
	<Trans key="saturday">Saturday</Trans>,
]

const months = [
	<Trans key="january">January</Trans>,
	<Trans key="february">February</Trans>,
	<Trans key="march">March</Trans>,
	<Trans key="april">April</Trans>,
	<Trans key="may">May</Trans>,
	<Trans key="june">June</Trans>,
	<Trans key="july">July</Trans>,
	<Trans key="august">August</Trans>,
	<Trans key="september">September</Trans>,
	<Trans key="october">October</Trans>,
	<Trans key="november">November</Trans>,
	<Trans key="december">December</Trans>,
]

type TileProps = SeasonalDaySettings & {
	day: ForecastDay
	identifier: TileIdentifier
	index: number
	isSeasonalTileGlowEnabled: (eventId: SeasonalEventId) => boolean
	temperatureUnit: TemperatureUnit
	timeZone?: string
	unitSystem: UnitSystem
}

export const Tile = ({
	day,
	enabledSeasonalEvents,
	hemisphere,
	identifier,
	index,
	isSeasonalEventBackgroundEnabled,
	isSeasonalEventEnabled,
	isSeasonalTileGlowEnabled,
	observingLocation,
	onToggleSeasonalEvent,
	onToggleSeasonalEventBackground,
	seasonalEventOverride,
	showSeasonalEvents,
	temperatureUnit,
	timeZone,
	unitSystem,
}: Readonly<TileProps>) => {
	const tileDate = getDateTime({
		timestamp: day.day * 1000,
		timeZone,
	}).toPlainDate()
	const dayDescriptor = days[tileDate.dayOfWeek % 7]
	const dateDescriptor = (
		<>
			{tileDate.day} {months[tileDate.month - 1]}
		</>
	)

	const displayedIdentifier =
		identifier === TileIdentifier.Day ? dayDescriptor : dateDescriptor

	const hiddenIdentifier =
		identifier === TileIdentifier.Day ? dateDescriptor : dayDescriptor

	const seasonalEvent = useSeasonalDay({
		day: day.day,
		enabledSeasonalEvents,
		hemisphere,
		seasonalEventOverride,
		showSeasonalEvents,
		timeZone,
	})

	const seasonalAccent =
		seasonalEvent && isSeasonalTileGlowEnabled(seasonalEvent.id)
			? ((hemisphere === Hemisphere.Southern
					? seasonalEvent.southernTileAccent
					: null) ??
				seasonalEvent.tileAccent ??
				null)
			: null
	const borderAngle = useMotionValue(0)
	const borderStops = seasonalAccent?.colors.join(', ') ?? 'transparent'
	const borderGradient = useMotionTemplate`conic-gradient(from ${borderAngle}deg, ${borderStops})`

	useEffect(() => {
		if (!seasonalAccent) return
		const controls = animate(borderAngle, 360, {
			duration: 12,
			ease: 'linear',
			repeat: Infinity,
		})

		return () => {
			controls.stop()
		}
	}, [borderAngle, seasonalAccent])

	return (
		<motion.div
			animate={{
				opacity: 1,
				scale: 1,
				transition: {
					delay: index * 0.1,
					duration: 2,
					type: 'spring',
				},
			}}
			className="group relative isolate h-full will-change-[transform,opacity]"
			data-recedes
			exit={{ opacity: 0, scale: 0.95 }}
			initial={{ opacity: 0, scale: 0.95 }}
		>
			{seasonalAccent && (
				<>
					<motion.div
						aria-hidden="true"
						className="pointer-events-none absolute -inset-1.5 rounded-3xl opacity-60 blur-sm saturate-200 transition duration-300 group-hover:opacity-70"
						style={{ background: borderGradient }}
					/>
					<motion.div
						aria-hidden="true"
						className="pointer-events-none absolute -inset-0.5 rounded-2xl"
						style={{ background: borderGradient }}
					/>
				</>
			)}
			<div className="relative z-10 flex h-full flex-col rounded-2xl border border-white/3 bg-[#24252b] p-5.5 shadow-md select-none">
				<SeasonalDayBadge
					className="absolute top-3 right-3 z-10"
					date={tileDate}
					event={seasonalEvent}
					hemisphere={hemisphere}
					isSeasonalEventBackgroundEnabled={isSeasonalEventBackgroundEnabled}
					isSeasonalEventEnabled={isSeasonalEventEnabled}
					observingLocation={observingLocation}
					onToggleSeasonalEvent={onToggleSeasonalEvent}
					onToggleSeasonalEventBackground={onToggleSeasonalEventBackground}
					showSeasonalEvents={showSeasonalEvents}
				/>
				<span className="origin-left scale-100 text-2xl font-bold text-white opacity-100 transition-[scale,opacity] delay-150 duration-300 will-change-[opacity,scale] group-hover:scale-95 group-hover:opacity-0">
					{displayedIdentifier}
				</span>
				<span className="absolute origin-left scale-95 text-2xl font-bold text-white opacity-0 transition-[scale,opacity] duration-300 will-change-[opacity,scale] group-hover:scale-100 group-hover:opacity-100 group-hover:delay-300">
					{hiddenIdentifier}
				</span>
				<Awaited
					className="my-auto flex items-center justify-between gap-4 pt-3"
					placeholder={
						<div className="text-dark-100">
							<PendingValue
								className="justify-items-start text-3xl"
								typicalValue="00"
							/>
							<br />
						</div>
					}
				>
					{hasWeather(day) ? (
						<TemperatureAndCondition
							day={day}
							temperatureUnit={temperatureUnit}
						/>
					) : null}
				</Awaited>
				<div className="flex flex-row justify-between gap-3 pt-4.5">
					<Statistic icon={IconUvIndex} typicalValue="0">
						{hasWeather(day) ? (
							<>
								<span aria-hidden>{Math.round(day.uv)}</span>
								<span className="sr-only">
									<Trans>
										The maximum UV index will be {Math.round(day.uv)}.
									</Trans>
								</span>
							</>
						) : null}
					</Statistic>
					<Statistic
						icon={IconWind}
						typicalValue={<WindSpeed unitSystem={unitSystem} wind={15} />}
					>
						{hasWeather(day) ? (
							<>
								<span aria-hidden>
									<WindSpeed unitSystem={unitSystem} wind={day.wind} />
								</span>
								<span className="sr-only">
									{unitSystem === UnitSystem.Metric ? (
										<Trans>
											The maximum wind speed will be {Math.round(day.wind)}{' '}
											kilometers per hour.
										</Trans>
									) : (
										<Trans>
											The maximum wind speed will be{' '}
											{Math.round(day.wind / 1.609344)} miles per hour.
										</Trans>
									)}
								</span>
							</>
						) : null}
					</Statistic>
					<Statistic icon={IconCloudRain} typicalValue="15%">
						{hasWeather(day) ? (
							<>
								<span aria-hidden>{`${Math.round(day.rain)}%`}</span>
								<span className="sr-only">
									<Trans>
										There is a {Math.round(day.rain)}% chance of precipitation.
									</Trans>
								</span>
							</>
						) : null}
					</Statistic>
				</div>
			</div>
		</motion.div>
	)
}

const TemperatureAndCondition = ({
	day,
	temperatureUnit,
}: Readonly<{ day: Data[number]; temperatureUnit: TemperatureUnit }>) => {
	const usesMetricTemperature = temperatureUnit === TemperatureUnit.Celsius

	return (
		<>
			<div className="flex flex-col">
				<div className="flex items-baseline gap-2">
					<span aria-hidden className="text-3xl text-dark-100">
						{Math.round(
							convertTemperature({
								temperature: day.max,
								usesMetricTemperature,
							}),
						)}
					</span>
					<span className="sr-only">
						<MaximumTemperatureDescription
							temperature={day.max}
							temperatureUnit={temperatureUnit}
						/>
					</span>
					<span aria-hidden className="text-lg text-dark-300">
						{Math.round(
							convertTemperature({
								temperature: day.min,
								usesMetricTemperature,
							}),
						)}
					</span>
					<span className="sr-only">
						<MinimumTemperatureDescription
							temperature={day.min}
							temperatureUnit={temperatureUnit}
						/>
					</span>
				</div>
				<span aria-hidden className="text-dark-100">
					{getConditionLabel(day.description)}
				</span>
				<span className="sr-only">
					<ConditionDescription code={day.description} />
				</span>
			</div>
			<Image
				alt=""
				className="h-14 w-14"
				height={56}
				priority
				quality={100}
				src={iconMap[day.description] ?? FewClouds}
				width={56}
			/>
		</>
	)
}

const Statistic = ({
	children,
	icon: Icon,
	typicalValue,
}: Readonly<{
	children: ReactNode
	icon: TablerIcon
	typicalValue: ReactNode
}>) => (
	<div className="flex flex-row items-center gap-1 text-sm text-dark-100">
		<Icon aria-hidden size={18} />
		<Awaited
			placeholder={
				<PendingValue
					className="justify-items-start"
					typicalValue={typicalValue}
				/>
			}
		>
			{children}
		</Awaited>
	</div>
)

const WindSpeed = ({
	unitSystem,
	wind,
}: Readonly<{ unitSystem: UnitSystem; wind: number }>) =>
	unitSystem === UnitSystem.Metric ? (
		<Trans>{Math.round(wind)} km/h</Trans>
	) : (
		<Trans>{Math.round(wind / 1.609344)} mph</Trans>
	)
