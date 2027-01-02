import { Trans } from '@lingui/react/macro'
import { IconAlertTriangle } from '@tabler/icons-react'
import { clsx } from 'clsx'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

import { useViewNavigation } from '../features/dashboard/hooks/use-view-navigation'
import {
	FORECAST_VIEW_IDS,
	getViewBackgroundColor,
} from '../features/dashboard/model/view-navigation'
import { DetailFallbackGlow } from '../features/dashboard/ui/detail-fallback-glow'
import { DirectionalView } from '../features/dashboard/ui/directional-view'
import { ViewIndicator } from '../features/dashboard/ui/view-indicator'
import {
	getBlockingWeatherErrorMessage,
	getInlineWeatherErrorMessage,
} from '../features/dashboard/ui/weather-errors'
import { useCalendarConnection } from '../features/integrations/hooks/use-calendar-connection'
import { getEventsInWindow } from '../features/integrations/lib/calendar-window'
import { createSpoofedCalendarData } from '../features/integrations/model/spoofed-calendar'
import { GoogleReconnectNotice } from '../features/integrations/ui/google-reconnect-notice'
import { UpcomingEvents } from '../features/integrations/ui/upcoming-events'
import { IdentifiedLocationIndicator } from '../features/location/ui/identified-location-indicator'
import {
	getEnabledSeasonalEventBackgrounds,
	getEnabledSeasonalEvents,
} from '../features/seasonal-events/core/enabled-events'
import { SeasonalEventId } from '../features/seasonal-events/core/types'
import {
	isLikelySoftwareRenderer,
	resolveHemisphere,
} from '../features/seasonal-events/core/utils'
import { useSeasonalEvents } from '../features/seasonal-events/hooks/use-seasonal-events'
import { useConfig } from '../features/settings/hooks/use-config'
import { hasValidCoordinates } from '../features/settings/model/config'
import { DashboardLayout } from '../features/settings/model/dashboard-layout'
import {
	getHasDismissedLayoutPromo,
	persistLayoutPromoDismissed,
} from '../features/settings/model/layout-promo'
import {
	SEASONAL_EVENT_BACKGROUND_TOGGLE_KEY_BY_ID,
	SEASONAL_EVENT_TILE_GLOW_TOGGLE_KEY_BY_ID,
	SEASONAL_EVENT_TOGGLE_KEY_BY_ID,
} from '../features/settings/model/seasonal-event-toggle-map'
import { Initialisation } from '../features/settings/ui/initialisation'
import { ReviewPrompt } from '../features/settings/ui/review-prompt'
import { Settings } from '../features/settings/ui/settings'
import { usePeriodicLocationRefresh } from '../features/weather/hooks/use-periodic-location-refresh'
import { useWeather } from '../features/weather/hooks/use-weather'
import { createPendingDays } from '../features/weather/model/forecast-day'
import { getTemperatureAccentColor } from '../features/weather/model/temperature-colour'
import { CaptionShadow } from '../features/weather/ui/layouts/caption-forecast'
import { BESIDE_EVENTS_CLASS_NAME } from '../features/weather/ui/layouts/forecast-day-parts'
import {
	ForecastLayoutView,
	isGlassLayout,
} from '../features/weather/ui/layouts/forecast-layout-view'
import { SoftEdgeMargin } from '../features/weather/ui/layouts/soft-edge-forecast'
import {
	Next24HoursDetailView,
	NEXT_24_HOURS_DETAIL_VIEW_IDS,
} from '../features/weather/ui/next-24-hours-tile'
import { Tile } from '../features/weather/ui/tile'
import { useWeatherTileGrid } from '../features/weather/ui/use-weather-tile-grid'
import { WeatherAlert } from '../features/weather/ui/weather-alert'
import { AsyncStatus } from '../shared/hooks/async-status'
import { useCurrentMinute } from '../shared/hooks/use-current-minute'
import { Alert } from '../shared/ui/alert'
import { AlertVariant } from '../shared/ui/alert-variant'
import { Button } from '../shared/ui/button'
import { LAYOUT_FADE, VIEW_TRANSITION } from '../shared/ui/layout-fade'
import { PromoPill } from '../shared/ui/promo-pill'

const WeatherDashboard = () => {
	// Marks the document so the global stylesheet disables page scrolling,
	// which only the new tab app wants.
	useEffect(() => {
		document.documentElement.setAttribute('data-weather-please-app', '')

		return () => {
			document.documentElement.removeAttribute('data-weather-please-app')
		}
	}, [])

	const [locationChangeToken, setLocationChangeToken] = useState(0)

	const { config, handleChange, input, isHydrated, setInput, updateConfig } =
		useConfig()
	const calendarConnection = useCalendarConnection()
	const now = useCurrentMinute()
	const [spoofedCalendarData] = useState(createSpoofedCalendarData)
	const shouldSpoofCalendarEvents =
		process.env.NODE_ENV === 'development' && config.spoofCalendarEvents
	const calendarAccounts = shouldSpoofCalendarEvents
		? spoofedCalendarData.accounts
		: calendarConnection.accounts
	const calendarEvents = shouldSpoofCalendarEvents
		? spoofedCalendarData.events
		: calendarConnection.events
	const [hasDismissedLayoutPromo, setHasDismissedLayoutPromo] = useState(
		getHasDismissedLayoutPromo,
	)
	const {
		alertData,
		degradedForecast,
		error,
		hasData,
		isLoading,
		next24HoursData,
		retry,
		status,
		weatherData,
		weatherMapData,
	} = useWeather(
		config.lat,
		config.lon,
		locationChangeToken,
		config.useAirQualityUvOverride,
	)
	const isOnboarded = Boolean(config.lat && config.lon)
	// Stays true while the panel leaves, so nothing ever appears beneath it.
	const [isOnboardingOpen, setIsOnboardingOpen] = useState(false)
	if (isHydrated && !isOnboarded && !isOnboardingOpen) setIsOnboardingOpen(true)
	const canShowDashboard = isHydrated && isOnboarded && !isOnboardingOpen
	const setupGlassRef = useRef<HTMLDivElement>(null)
	const shouldReduceMotion = useReducedMotion()
	// A glass layout is there sooner, to take over the panel's glass.
	const isTakingOverSetup =
		isOnboardingOpen &&
		isOnboarded &&
		!shouldReduceMotion &&
		isGlassLayout(config.dashboardLayout)
	const hemisphere = resolveHemisphere({
		hemisphereOverride: config.hemisphereOverride,
		latitude: config.lat,
		seasonalEventOverride: config.seasonalEventOverride,
	})
	const observingLocation = hasValidCoordinates(config)
		? { latitude: Number(config.lat), longitude: Number(config.lon) }
		: undefined
	const isSoftwareRenderer = isLikelySoftwareRenderer()
	const canShowSeasonalEvents =
		config.showSeasonalEvents && isHydrated && isOnboarded
	const enabledSeasonalEventBackgrounds =
		getEnabledSeasonalEventBackgrounds(config)
	const enabledSeasonalEvents = getEnabledSeasonalEvents(config)
	const canShowNext24HoursView = next24HoursData.length > 0
	const {
		activeAvailableViewId,
		handleViewIndicatorMouseEnter,
		handleViewIndicatorMouseLeave,
		handleViewIndicatorSelect,
		handleViewTouchEnd,
		handleViewTouchStart,
		isViewIndicatorHovered,
		isViewIndicatorVisible,
		previousTransitionViewId,
		viewFrameRef,
	} = useViewNavigation({ canShowNext24HoursView })

	const temperatureAccentColor = getTemperatureAccentColor(
		next24HoursData[0]?.temperature ?? 0,
	)
	const shouldBlurSeasonalEffects = activeAvailableViewId !== 'forecast'

	const activeSeasonalEvent = useSeasonalEvents({
		dailyArt: config,
		enabledEvents: enabledSeasonalEventBackgrounds,
		hemisphere,
		isEnabled: config.showSeasonalEvents,
		isHydrated,
		isOnboarded: isHydrated && isOnboarded,
		location: observingLocation,
		seasonalBackground: config.seasonalBackground,
		seasonalEventOverride: config.seasonalEventOverride,
		shouldBlurEffects: shouldBlurSeasonalEffects,
		shouldPreferSeasonalBackgrounds: config.shouldPreferSeasonalBackgrounds,
	})
	const shouldShowDetailFallbackGlow =
		activeAvailableViewId !== 'forecast' && !activeSeasonalEvent

	useEffect(() => {
		if (error) {
			console.error('Weather fetch error:', error)
		}
	}, [error])

	usePeriodicLocationRefresh({
		enabled: config.periodicLocationUpdate,
		lat: config.lat,
		lon: config.lon,
		onLocationChange: (coords) => {
			setLocationChangeToken((current) => current + 1)
			updateConfig(coords)
		},
	})

	const dismissLayoutPromo = () => setHasDismissedLayoutPromo(true)

	const shouldShowLayoutPromoPill = canShowDashboard && !hasDismissedLayoutPromo

	// Remembers that a new install skips the alert once its settings are saved.
	useEffect(() => {
		if (hasDismissedLayoutPromo) persistLayoutPromoDismissed()
	}, [hasDismissedLayoutPromo])

	const handleSettingsOpened = () => {
		if (shouldShowLayoutPromoPill) {
			dismissLayoutPromo()
		}
	}

	const shouldShowGoogleReconnectNotice =
		canShowDashboard && calendarConnection.shouldShowGoogleReconnectNotice

	const googleReconnectNotice = shouldShowGoogleReconnectNotice ? (
		<GoogleReconnectNotice calendarConnection={calendarConnection} />
	) : null

	const isSeasonalEventEnabled = (eventId: SeasonalEventId) =>
		input[SEASONAL_EVENT_TOGGLE_KEY_BY_ID[eventId]]
	const isSeasonalEventBackgroundEnabled = (eventId: SeasonalEventId) =>
		input[SEASONAL_EVENT_BACKGROUND_TOGGLE_KEY_BY_ID[eventId]]

	const isSeasonalTileGlowEnabled = (eventId: SeasonalEventId) =>
		config[SEASONAL_EVENT_TILE_GLOW_TOGGLE_KEY_BY_ID[eventId]] &&
		!isSoftwareRenderer

	const toggleSeasonalEvent = (eventId: SeasonalEventId, enabled: boolean) => {
		handleChange(SEASONAL_EVENT_TOGGLE_KEY_BY_ID[eventId], enabled)
	}
	const toggleSeasonalEventBackground = (
		eventId: SeasonalEventId,
		enabled: boolean,
	) => {
		handleChange(SEASONAL_EVENT_BACKGROUND_TOGGLE_KEY_BY_ID[eventId], enabled)
	}

	const seasonalDaySettings = {
		enabledSeasonalEvents,
		hemisphere,
		isSeasonalEventBackgroundEnabled,
		isSeasonalEventEnabled,
		observingLocation,
		onToggleSeasonalEvent: toggleSeasonalEvent,
		onToggleSeasonalEventBackground: toggleSeasonalEventBackground,
		seasonalEventOverride: config.seasonalEventOverride,
		showSeasonalEvents: canShowSeasonalEvents,
	}
	const dayCount = parseInt(config.daysToRetrieve)
	const availableDays =
		isLoading || (isTakingOverSetup && !hasData)
			? createPendingDays({ count: dayCount, now })
			: weatherData.slice(0, dayCount)
	const forecastDays =
		canShowDashboard || isTakingOverSetup ? availableDays : []
	const tiles =
		config.dashboardLayout === DashboardLayout.Tiles
			? forecastDays.map((day, index) => (
					<Tile
						{...seasonalDaySettings}
						day={day}
						identifier={config.identifier}
						index={index}
						isSeasonalTileGlowEnabled={isSeasonalTileGlowEnabled}
						key={day.day}
						temperatureUnit={config.temperatureUnit}
						unitSystem={config.unitSystem}
					/>
				))
			: []
	const isSoftEdgeLayout = config.dashboardLayout === DashboardLayout.SoftEdge
	const isLocationInLayout =
		(config.dashboardLayout === DashboardLayout.Caption || isSoftEdgeLayout) &&
		activeAvailableViewId === 'forecast' &&
		forecastDays.length > 0
	const canShowCalendarEvents = canShowDashboard && config.showCalendarEvents
	const visibleEvents = canShowCalendarEvents
		? getEventsInWindow({
				days: config.calendarDaysToShow,
				events: calendarEvents,
				now,
			})
		: []
	const isLoadingEvents =
		canShowCalendarEvents &&
		!shouldSpoofCalendarEvents &&
		calendarConnection.isLoadingFirstEvents &&
		visibleEvents.length === 0
	const hasEventsBeside =
		(visibleEvents.length > 0 || isLoadingEvents) && !isSoftEdgeLayout
	const { gridStyle } = useWeatherTileGrid({
		hasEventsBeside,
		tileCount: tiles.length,
	})

	const shouldShowBlockingError =
		canShowDashboard && status === AsyncStatus.Error && !hasData
	const shouldShowInlineError = status === AsyncStatus.Error && hasData
	const blockingWeatherErrorMessage = shouldShowBlockingError
		? getBlockingWeatherErrorMessage(error)
		: null

	return (
		<>
			{config.showAlerts && (
				<AnimatePresence>
					<WeatherAlert
						{...alertData}
						shouldShowDegradedForecastAlert={Boolean(degradedForecast)}
						// A second row would cover this layout's date.
						shouldUseRow={
							isSoftEdgeLayout && activeAvailableViewId === 'forecast'
						}
						showPrecipitationAlerts={config.showPrecipitationAlerts}
						showUvAlerts={config.showUvAlerts}
						showVisibilityAlerts={config.showVisibilityAlerts}
						showWindAlerts={config.showWindAlerts}
						unitSystem={config.unitSystem}
						useCompactAlerts={config.useCompactAlerts}
					/>
				</AnimatePresence>
			)}
			{shouldShowGoogleReconnectNotice ? null : (
				<ReviewPrompt config={config} setInput={setInput} />
			)}
			<AnimatePresence>
				<motion.main
					animate={{
						backgroundColor: getViewBackgroundColor(activeAvailableViewId),
					}}
					className="relative h-screen min-h-21 w-screen min-w-21 overflow-hidden"
					initial={false}
					onTouchEnd={handleViewTouchEnd}
					onTouchStart={handleViewTouchStart}
					ref={viewFrameRef}
					transition={{ duration: 0.35, ease: 'easeOut' }}
				>
					<DetailFallbackGlow
						activeViewId={activeAvailableViewId}
						isVisible={shouldShowDetailFallbackGlow}
						temperatureAccentColor={temperatureAccentColor}
					/>
					<DirectionalView
						activeViewId={activeAvailableViewId}
						className={clsx(
							'items-center p-6',
							hasEventsBeside
								? BESIDE_EVENTS_CLASS_NAME
								: 'flex justify-center',
						)}
						previousTransitionViewId={previousTransitionViewId}
						viewId="forecast"
					>
						<div
							className="relative grid w-fit max-w-[calc(100vw-3rem)] auto-rows-max grid-cols-1 items-stretch gap-5"
							style={gridStyle}
						>
							<Initialisation
								glassRef={setupGlassRef}
								handleChange={handleChange}
								input={input}
								onClosed={() => setIsOnboardingOpen(false)}
								pending={isHydrated && !isOnboarded}
								setInput={setInput}
							/>
							{shouldShowBlockingError ? (
								<div className="col-span-full mx-auto flex w-full max-w-[74ch] flex-col items-center justify-center gap-4">
									<Alert
										icon={IconAlertTriangle}
										variant={AlertVariant.InfoRed}
									>
										{blockingWeatherErrorMessage}
									</Alert>
									<Button className="ml-auto" onClick={retry}>
										<Trans>Retry</Trans>
									</Button>
								</div>
							) : (
								<>
									{shouldShowInlineError && error && (
										<div
											className="col-span-full mx-auto w-full max-w-[74ch]"
											data-recedes
										>
											<Alert
												icon={IconAlertTriangle}
												variant={AlertVariant.InfoRed}
											>
												<div className="flex items-center justify-between gap-3">
													<span>{getInlineWeatherErrorMessage(error)}</span>
													<Button className="ml-auto" onClick={retry}>
														<Trans>Retry</Trans>
													</Button>
												</div>
											</Alert>
										</div>
									)}
									<AnimatePresence>{tiles}</AnimatePresence>
								</>
							)}
						</div>
					</DirectionalView>
					{config.dashboardLayout === DashboardLayout.Caption &&
					activeSeasonalEvent &&
					forecastDays.length > 0 ? (
						<motion.div
							animate={{
								opacity: activeAvailableViewId === 'forecast' ? 1 : 0,
							}}
							className="pointer-events-none absolute inset-0 z-1 overflow-hidden"
							initial={{ opacity: 0 }}
							transition={LAYOUT_FADE.transition}
						>
							<CaptionShadow />
						</motion.div>
					) : null}
					{isSoftEdgeLayout && forecastDays.length > 0 ? (
						<SoftEdgeMargin isVisible={activeAvailableViewId === 'forecast'} />
					) : null}
					{config.dashboardLayout !== DashboardLayout.Tiles &&
					forecastDays.length > 0 ? (
						<motion.div
							animate={
								activeAvailableViewId === 'forecast'
									? { visibility: 'visible', y: 0 }
									: { transitionEnd: { visibility: 'hidden' }, y: -24 }
							}
							aria-hidden={activeAvailableViewId !== 'forecast'}
							// Like the calendar below, this stays outside the forecast view, whose
							// opacity would stop the panels blurring the scene. For the same
							// reason it only moves here, and each part of a layout fades itself.
							className={clsx(
								'pointer-events-none absolute inset-0 will-change-transform',
								// Caption reaches under the view navigation, which would
								// otherwise take clicks meant for its days.
								config.dashboardLayout === DashboardLayout.Caption
									? 'z-31'
									: 'z-10',
							)}
							inert={activeAvailableViewId !== 'forecast'}
							initial={false}
							transition={VIEW_TRANSITION}
						>
							<ForecastLayoutView
								accounts={calendarAccounts}
								days={forecastDays}
								events={visibleEvents}
								glassOriginRef={isTakingOverSetup ? setupGlassRef : undefined}
								identifier={config.identifier}
								isLoadingEvents={isLoadingEvents}
								isVisible={activeAvailableViewId === 'forecast'}
								layout={config.dashboardLayout}
								locale={config.lang}
								location={
									<IdentifiedLocationIndicator
										lat={config.lat}
										locale={config.lang}
										lon={config.lon}
										variant="text"
									/>
								}
								seasonalDaySettings={seasonalDaySettings}
								temperatureUnit={config.temperatureUnit}
								unitSystem={config.unitSystem}
							/>
						</motion.div>
					) : null}
					<AnimatePresence>
						{hasEventsBeside ? (
							<UpcomingEvents
								accounts={calendarAccounts}
								events={visibleEvents}
								isLoading={isLoadingEvents}
								isVisible={activeAvailableViewId === 'forecast'}
								key="events"
								locale={config.lang}
								notice={googleReconnectNotice}
								now={now}
							/>
						) : null}
					</AnimatePresence>
					{googleReconnectNotice && !hasEventsBeside ? (
						<motion.div
							animate={
								activeAvailableViewId === 'forecast'
									? { opacity: 1, x: 0 }
									: { opacity: 0, x: 24 }
							}
							aria-hidden={activeAvailableViewId !== 'forecast'}
							// An opacity compositing hint creates a backdrop root and prevents
							// the notice from blurring the forecast behind this overlay.
							className="absolute top-6 right-6 z-10 max-w-[calc(100vw-3rem)] will-change-transform"
							inert={activeAvailableViewId !== 'forecast'}
							initial={false}
							transition={{ duration: 0.25, ease: 'easeOut' }}
						>
							{googleReconnectNotice}
						</motion.div>
					) : null}
					{canShowNext24HoursView
						? NEXT_24_HOURS_DETAIL_VIEW_IDS.map((viewId) => (
								<DirectionalView
									activeViewId={activeAvailableViewId}
									key={viewId}
									previousTransitionViewId={previousTransitionViewId}
									viewId={viewId}
								>
									<Next24HoursDetailView
										data={next24HoursData}
										isActive={activeAvailableViewId === viewId}
										temperatureUnit={config.temperatureUnit}
										unitSystem={config.unitSystem}
										viewId={viewId}
										weatherMapData={weatherMapData}
									/>
								</DirectionalView>
							))
						: null}
					{canShowNext24HoursView ? (
						<ViewIndicator
							activeViewId={activeAvailableViewId}
							isVisible={isViewIndicatorVisible || isViewIndicatorHovered}
							onMouseEnter={handleViewIndicatorMouseEnter}
							onMouseLeave={handleViewIndicatorMouseLeave}
							onSelectView={handleViewIndicatorSelect}
							viewIds={FORECAST_VIEW_IDS}
						/>
					) : null}
				</motion.main>
			</AnimatePresence>

			{isLocationInLayout || !canShowDashboard ? null : (
				<div className="fixed bottom-6 left-6 z-31">
					<IdentifiedLocationIndicator
						lat={config.lat}
						locale={config.lang}
						lon={config.lon}
					/>
				</div>
			)}

			<Settings
				calendarConnection={calendarConnection}
				handleChange={handleChange}
				input={input}
				onOpen={handleSettingsOpened}
			/>

			<AnimatePresence>
				{shouldShowLayoutPromoPill ? (
					<PromoPill key="layout" onDismiss={dismissLayoutPromo}>
						<Trans>Your new tab has a new look. Change it in settings</Trans>
					</PromoPill>
				) : null}
			</AnimatePresence>
		</>
	)
}

export default WeatherDashboard
