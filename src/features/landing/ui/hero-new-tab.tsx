'use client'

import type { ReactNode } from 'react'

import {
	IconArrowLeft,
	IconArrowRight,
	IconPlus,
	IconPuzzle,
	IconReload,
} from '@tabler/icons-react'
import { clsx } from 'clsx'
import { motion, useReducedMotion } from 'framer-motion'
import { Suspense, useEffect, useState } from 'react'

import type { Data } from '../../weather/model/types'

import { useCurrentMinute } from '../../../shared/hooks/use-current-minute'
import { useTemporal } from '../../../shared/hooks/use-temporal'
import { getCurrentDateTime } from '../../../shared/lib/time'
import { LAYOUT_FADE } from '../../../shared/ui/layout-fade'
import { createSpoofedCalendarData } from '../../integrations/model/spoofed-calendar'
import { EventAgenda } from '../../integrations/ui/event-agenda'
import { Hemisphere } from '../../seasonal-events/core/types'
import { TileIdentifier } from '../../settings/model/tile-identifier'
import { TemperatureUnit, UnitSystem } from '../../settings/model/unit-system'
import { ClockForecast } from '../../weather/ui/layouts/clock-forecast'
import { HeroBackground } from './hero-background'
import { LandingI18nProvider } from './landing-i18n-provider'
import { SiteLogo } from './site-logo'

export const HERO_TAB_OPEN_DELAY_MS = 1850

export const HeroNewTab = ({ forecast }: Readonly<{ forecast: Data }>) => {
	const shouldReduceMotion = useReducedMotion()
	const [scene, setScene] = useState<'idle' | 'open' | 'playing'>('idle')
	const isOpen = scene === 'open'

	useEffect(() => {
		if (shouldReduceMotion) {
			const frameId = window.requestAnimationFrame(() => setScene('open'))
			return () => window.cancelAnimationFrame(frameId)
		}

		let timeoutId: number | undefined
		// Background tabs run timers but draw no frames, so the timer has to wait for
		// the cursor. Otherwise the tab would open first, and never again after it.
		const frameId = window.requestAnimationFrame(() => {
			setScene('playing')
			timeoutId = window.setTimeout(
				() => setScene('open'),
				HERO_TAB_OPEN_DELAY_MS,
			)
		})

		return () => {
			window.cancelAnimationFrame(frameId)
			window.clearTimeout(timeoutId)
		}
	}, [shouldReduceMotion])

	return (
		<LandingI18nProvider>
			<div
				aria-label="Weather Please open in a new browser tab, showing the time, a five-day forecast, and upcoming calendar events over ink drifting in water"
				className="@container relative mx-auto mt-14 hidden h-(--hero-frame-height) w-[calc(100%-6rem)] max-w-248 rounded-t-2xl border border-b-0 border-white/8 bg-dark-800 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] [--hero-frame-height:35rem] [--hero-scale:tan(atan2(100cqw,1600px))] lg:block"
				data-hero-new-tab={scene}
				role="img"
			>
				{/* Kept out of the rounded layer below, because Chrome ignores the masks
			    on the blur inside rounded corners. The top is the height of the
			    browser's toolbars. */}
				<div
					className="absolute inset-x-0 top-[calc(5.375rem*var(--hero-scale))] bottom-0 isolate overflow-hidden"
					data-glass-background
				>
					<HeroBackground isOpen={isOpen} />
				</div>
				{/* Laid out at a 1600px desktop size and scaled to fit, so the
			    layout matches the app. */}
				<div className="absolute inset-0 overflow-hidden rounded-t-[inherit]">
					<div
						className="pointer-events-none absolute top-0 left-1/2 flex h-[calc(var(--hero-frame-height)/var(--hero-scale))] w-400 origin-top -translate-x-1/2 scale-(--hero-scale) flex-col select-none"
						inert
					>
						<div className="flex h-10.5 shrink-0 items-end gap-0.5 bg-[#18191b] px-2.5">
							<BrowserTab
								icon={<span className="size-4 rounded bg-[#5f6368]" />}
								isActive={!isOpen}
								label="Inbox"
							/>
							<BrowserTab
								className={clsx(
									'transition-[width,opacity,padding] duration-400 ease-out',
									!isOpen && 'w-0! px-0! opacity-0',
								)}
								icon={<SiteLogo size={16} />}
								isActive={isOpen}
								label="New tab"
							/>
							<div className="relative ml-1 flex size-7.5 items-center justify-center self-center rounded-full text-[#bdc1c6]">
								{scene === 'playing' && (
									<>
										<span className="absolute inset-0 animate-hero-new-tab-hover rounded-full bg-white/12" />
										<HeroCursor />
									</>
								)}
								<IconPlus className="relative" size={18} />
							</div>
						</div>
						<div className="flex h-11 shrink-0 items-center gap-4 bg-[#35363a] px-3.5 text-[#9aa0a6]">
							<IconArrowLeft size={16} />
							<IconArrowRight size={16} />
							<IconReload size={16} />
							<div
								className={clsx(
									'flex h-7.5 flex-1 items-center rounded-full bg-[#202124] px-3.5 text-[13px]',
									isOpen && 'ring-2 ring-[#8ab4f8]',
								)}
							>
								Search Google or type a URL
							</div>
							<IconPuzzle size={16} />
						</div>
						<div className="relative flex-1">
							{isOpen ? (
								<Suspense>
									<HeroDashboardWhenReady forecast={forecast} />
								</Suspense>
							) : (
								<PreviousPage />
							)}
						</div>
					</div>
				</div>
			</div>
		</LandingI18nProvider>
	)
}

const SEASONAL_DAY_SETTINGS = {
	hemisphere: Hemisphere.Southern,
	isSeasonalEventBackgroundEnabled: () => false,
	isSeasonalEventEnabled: () => false,
	onToggleSeasonalEvent: () => undefined,
	onToggleSeasonalEventBackground: () => undefined,
	showSeasonalEvents: false,
}

const HERO_EVENT_IDS = new Set([
	'spoof-coffee',
	'spoof-dentist',
	'spoof-one-on-one',
	'spoof-standup',
])

// The page still works without this sample, so it is left out if the browser
// cannot show dates.
const HeroDashboardWhenReady = ({ forecast }: Readonly<{ forecast: Data }>) =>
	useTemporal() ? <HeroDashboard forecast={forecast} /> : null

const HeroDashboard = ({ forecast }: Readonly<{ forecast: Data }>) => {
	const [{ accounts, events }] = useState(createSpoofedCalendarData)
	const [today] = useState(getCurrentDateTime)
	const now = useCurrentMinute()
	const heroEvents = events.filter(({ id }) => HERO_EVENT_IDS.has(id))

	return (
		<div className="absolute inset-0">
			<ClockForecast
				accounts={accounts}
				// The forecast is for Perth, so its days start at Perth's midnight.
				// Counting from the visitor's own date keeps the day names right.
				days={forecast.map((day, index) => ({
					...day,
					day: today.add({ days: index }).startOfDay().epochMilliseconds / 1000,
				}))}
				events={heroEvents}
				fade={LAYOUT_FADE}
				identifier={TileIdentifier.Day}
				locale="en"
				seasonalDaySettings={SEASONAL_DAY_SETTINGS}
				temperatureUnit={TemperatureUnit.Celsius}
				unitSystem={UnitSystem.Metric}
			/>
			{/* Lined up with the app's own events. Their soft edge is in the
		    background, because rounded corners would break its blur. */}
			<motion.div
				{...LAYOUT_FADE}
				className="absolute inset-y-0 right-0 w-76 px-6 pt-6 text-sm leading-4.75 text-white/94 [--muted-text:rgb(255_255_255/0.84)]"
			>
				<EventAgenda
					accounts={accounts}
					events={heroEvents}
					locale="en"
					now={now}
				/>
			</motion.div>
		</div>
	)
}

const BrowserTab = ({
	className,
	icon,
	isActive,
	label,
}: Readonly<{
	className?: string
	icon: ReactNode
	isActive: boolean
	label: string
}>) => (
	<div
		className={clsx(
			'flex h-8.5 w-52.5 items-center gap-2 overflow-hidden rounded-t-[10px] px-3 text-[12.5px] whitespace-nowrap',
			isActive ? 'bg-[#35363a] text-[#e8eaed]' : 'text-[#9aa0a6]',
			className,
		)}
	>
		<span className="flex shrink-0">{icon}</span>
		{label}
	</div>
)

const HeroCursor = () => (
	<svg
		aria-hidden="true"
		className="absolute top-1/2 left-1/2 z-10 h-6.5 w-4.5 origin-top-left animate-hero-cursor drop-shadow-sm"
		fill="black"
		stroke="white"
		strokeLinejoin="round"
		strokeWidth="1.25"
		viewBox="0 0 18 26"
	>
		<path d="M1 1v20l5.2-5 4.2 8.6 3.4-1.7-4.2-8.3H17L1 1Z" />
	</svg>
)

const PreviousPage = () => (
	<div className="absolute inset-0 flex flex-col gap-3.5 bg-[#1f1f1f] px-12 py-9">
		{PREVIOUS_PAGE_LINE_WIDTHS.map((width, index) => (
			<span
				className="h-3.5 rounded-md bg-[#2c2c2c] first:h-5.5"
				key={index}
				style={{ width }}
			/>
		))}
	</div>
)

const PREVIOUS_PAGE_LINE_WIDTHS = [
	'30%',
	'92%',
	'88%',
	'95%',
	'60%',
	'90%',
	'84%',
	'70%',
]
