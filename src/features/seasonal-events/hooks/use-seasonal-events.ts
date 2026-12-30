import { useEffect, useRef, useState } from 'react'

import type { DailyArtSettings } from '../../daily-art/model/daily-art'
import type { DailyArtBackground } from '../../daily-art/render/launch-daily-art'
import type {
	SeasonalBackground,
	SeasonalEffectId,
	SeasonalEventLocation,
	SeasonalEventOverride,
} from '../core/types'

import { getCurrentDate, getCurrentDateTime } from '../../../shared/lib/time'
import {
	getDailyArt,
	getDailyArtDay,
	MIDDLE_VIVIDNESS,
} from '../../daily-art/model/daily-art'
import { applySeasonalEventEffectBlur } from '../core/effect-blur'
import {
	Hemisphere,
	SEASONAL_BACKGROUND_AUTOMATIC,
	SEASONAL_BACKGROUND_DAILY_ART,
	SEASONAL_EVENT_OVERRIDE_NONE,
	SeasonalEventId,
} from '../core/types'
import { hasSouthernBackground, isLikelySoftwareRenderer } from '../core/utils'

type SeasonalEventsModule = typeof import('../core/seasonal-events-module')

type UseSeasonalEventsOptions = {
	dailyArt?: DailyArtSettings
	enabledEvents?: Set<SeasonalEventId>
	hemisphere?: Hemisphere
	isEnabled: boolean
	isHydrated?: boolean
	isOnboarded?: boolean
	location?: SeasonalEventLocation
	seasonalBackground?: SeasonalBackground
	seasonalEventOverride?: SeasonalEventOverride
	shouldBlurEffects?: boolean
	shouldPreferSeasonalBackgrounds?: boolean
}

let seasonalEventsModulePromise: null | Promise<SeasonalEventsModule> = null

const loadSeasonalEventsModule = () => {
	if (!seasonalEventsModulePromise) {
		seasonalEventsModulePromise = import('../core/seasonal-events-module')
	}

	return seasonalEventsModulePromise
}

export const useSeasonalEvents = ({
	dailyArt,
	enabledEvents,
	hemisphere,
	isEnabled,
	isHydrated = true,
	isOnboarded = true,
	location,
	seasonalBackground = SEASONAL_BACKGROUND_AUTOMATIC,
	seasonalEventOverride = SEASONAL_EVENT_OVERRIDE_NONE,
	shouldBlurEffects = false,
	shouldPreferSeasonalBackgrounds = false,
}: Readonly<UseSeasonalEventsOptions>) => {
	const [dateKey, setDateKey] = useState(() => getCurrentDate().toString())
	const [activeEvent, setActiveEvent] = useState<null | SeasonalEventId>()
	const shouldResolveActiveEvent = isHydrated && isEnabled && isOnboarded
	const usesDailyArt = seasonalBackground === SEASONAL_BACKGROUND_DAILY_ART
	if (!shouldResolveActiveEvent && activeEvent !== undefined) {
		setActiveEvent(undefined)
	}
	// Onboarding opens on the daily art, which needs no location. It then stays up
	// until the day's event is known, so that the picture never blinks away.
	const [hasWelcomed, setHasWelcomed] = useState(false)
	if (isHydrated && !isOnboarded && !hasWelcomed) {
		setHasWelcomed(true)
	}
	const isWelcomeBackground = usesDailyArt && isHydrated && hasWelcomed
	const hasPermanentBackground =
		seasonalBackground !== SEASONAL_BACKGROUND_AUTOMATIC
	const shouldUseSeasonalBackground =
		isEnabled && (!hasPermanentBackground || shouldPreferSeasonalBackgrounds)
	const canShowBackground =
		isWelcomeBackground ||
		(isHydrated &&
			isOnboarded &&
			(!shouldUseSeasonalBackground || activeEvent !== undefined))
	const fallbackBackground = hasPermanentBackground ? seasonalBackground : null
	const effectiveActiveEvent: null | SeasonalEffectId = canShowBackground
		? ((shouldUseSeasonalBackground ? activeEvent : null) ?? fallbackBackground)
		: null
	const dailyArtDay = getDailyArtDay(Temporal.PlainDate.from(dateKey))
	const art =
		effectiveActiveEvent === SEASONAL_BACKGROUND_DAILY_ART && dailyArt
			? getDailyArt({ ...dailyArt, day: dailyArtDay })
			: null
	const dailyArtId = art?.id
	const dailyArtComposition = art?.composition ?? 0
	const dailyArtVividness = dailyArt?.dailyArtVividness ?? MIDDLE_VIVIDNESS
	const dailyArtVividnessRef = useRef(dailyArtVividness)
	const dailyArtBackgroundRef = useRef<DailyArtBackground | null>(null)
	const effectHemisphere = hasSouthernBackground(effectiveActiveEvent)
		? (hemisphere ?? Hemisphere.Northern)
		: undefined
	const usesLocation =
		effectiveActiveEvent === SeasonalEventId.EarthDay ||
		effectiveActiveEvent === SeasonalEventId.NewYearsDay ||
		effectiveActiveEvent === SeasonalEventId.NewYearsEve
	const effectLatitude = usesLocation ? location?.latitude : undefined
	const effectLongitude = usesLocation ? location?.longitude : undefined

	useEffect(() => {
		if (!shouldResolveActiveEvent) {
			return
		}

		let hasCanceled = false

		const resolveActiveEvent = async () => {
			try {
				const seasonalEvents = await loadSeasonalEventsModule()
				if (hasCanceled) {
					return
				}
				const nextActiveEvent = seasonalEvents.getActiveSeasonalEvent({
					date: getCurrentDate(),
					enabledEvents,
					hemisphere,
					seasonalEventOverride,
				})
				setActiveEvent(nextActiveEvent)
			} catch (error) {
				if (hasCanceled) {
					return
				}
				console.error('Failed to load seasonal events module', error)
				setActiveEvent(null)
			}
		}

		void resolveActiveEvent()

		return () => {
			hasCanceled = true
		}
	}, [
		dateKey,
		enabledEvents,
		hemisphere,
		seasonalEventOverride,
		shouldResolveActiveEvent,
	])

	const shouldFollowDate =
		shouldResolveActiveEvent ||
		isWelcomeBackground ||
		(usesDailyArt && isHydrated && isOnboarded)

	useEffect(() => {
		if (!shouldFollowDate) {
			return
		}

		let timeoutId: null | ReturnType<typeof setTimeout> = null

		const scheduleNextTick = () => {
			const now = getCurrentDateTime()
			const nextMidnight = now.add({ days: 1 }).startOfDay()
			const delay = Math.max(
				nextMidnight.epochMilliseconds - now.epochMilliseconds,
				0,
			)

			timeoutId = setTimeout(() => {
				setDateKey(getCurrentDate().toString())
				scheduleNextTick()
			}, delay)
		}

		scheduleNextTick()

		return () => {
			if (timeoutId !== null) {
				clearTimeout(timeoutId)
			}
		}
	}, [shouldFollowDate])

	useEffect(() => {
		if (isLikelySoftwareRenderer()) {
			return
		}
		if (
			!effectiveActiveEvent ||
			effectiveActiveEvent === SEASONAL_BACKGROUND_DAILY_ART
		) {
			return
		}
		let cleanup = () => {}
		let hasCanceled = false

		const runEvent = async () => {
			try {
				const seasonalEvents = await loadSeasonalEventsModule()
				if (hasCanceled) {
					return
				}
				const nextCleanup = await seasonalEvents.runSeasonalEvent({
					eventId: effectiveActiveEvent,
					hemisphere: effectHemisphere,
					location:
						effectLatitude === undefined || effectLongitude === undefined
							? undefined
							: { latitude: effectLatitude, longitude: effectLongitude },
				})

				if (hasCanceled) {
					nextCleanup()
					return
				}

				cleanup = nextCleanup
			} catch (error) {
				console.error('Failed to load seasonal event', error)
			}
		}

		void runEvent()

		return () => {
			hasCanceled = true
			cleanup()
		}
	}, [effectiveActiveEvent, effectHemisphere, effectLatitude, effectLongitude])

	useEffect(() => {
		if (!dailyArtId || isLikelySoftwareRenderer()) {
			return
		}
		let hasCanceled = false

		const showDailyArt = async () => {
			try {
				const { launchDailyArt } =
					await import('../../daily-art/render/launch-daily-art')
				if (hasCanceled) {
					return
				}
				dailyArtBackgroundRef.current = launchDailyArt({
					art: {
						composition: dailyArtComposition,
						day: dailyArtDay,
						id: dailyArtId,
					},
					vividness: dailyArtVividnessRef.current,
				})
			} catch (error) {
				console.error('Failed to load daily art', error)
			}
		}

		void showDailyArt()

		return () => {
			hasCanceled = true
			dailyArtBackgroundRef.current?.dispose()
			dailyArtBackgroundRef.current = null
		}
	}, [dailyArtComposition, dailyArtDay, dailyArtId])

	// Recolours the picture in place, so it does not start again.
	useEffect(() => {
		dailyArtVividnessRef.current = dailyArtVividness
		dailyArtBackgroundRef.current?.setVividness(dailyArtVividness)
	}, [dailyArtVividness])

	useEffect(() => {
		if (!effectiveActiveEvent || typeof document === 'undefined') {
			return
		}

		const applyCurrentBlurState = () => {
			applySeasonalEventEffectBlur({ shouldBlurEffects })
		}
		const mutationObserver = new MutationObserver(applyCurrentBlurState)

		applyCurrentBlurState()
		mutationObserver.observe(document.body, { childList: true })

		return () => {
			mutationObserver.disconnect()
			applySeasonalEventEffectBlur({ shouldBlurEffects: false })
		}
	}, [effectiveActiveEvent, shouldBlurEffects])

	return effectiveActiveEvent
}
