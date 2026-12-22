import tzLookup from '@photostructure/tz-lookup'
import { Body, Observer, SearchRiseSet } from 'astronomy-engine'

import type { SeasonalEventLocation } from '../core/types'

import { getSystemTimeZone } from '../../../shared/lib/time'
import { SeasonalEventId } from '../core/types'

export type NewYearBayEvent =
	| SeasonalEventId.NewYearsDay
	| SeasonalEventId.NewYearsEve

/** Hours count from the start of December 31, so midnight is 24. */
export type NewYearBayTimeline = {
	event: NewYearBayEvent
	midnight: number
	sunrise: number
	sunset: number
	year: number
}

export const MIDNIGHT_HOUR = 24

const HOUR_MS = 3_600_000
const TIMELINE_HOURS = 48
const EVE_PREVIEW_HOUR = 24.4
const DAY_PREVIEW_HOUR = 38
const DAWN_LEAD_MINUTES = 70
const DAWN_SETTLED_MINUTES = 40
const DAWN_REPLAY_SECONDS = 6
// The sun stops just above the hills, keeping the page dark all day.
const HELD_SUNRISE_PROGRESS = 0.74
const DUSK_PROGRESS = 0.4

export function clamp(value: number, min = 0, max = 1): number {
	return Math.min(max, Math.max(min, value))
}

export function createNewYearBayTimeline({
	event,
	location,
	now,
}: {
	event: NewYearBayEvent
	location?: SeasonalEventLocation
	now: Temporal.ZonedDateTime
}): NewYearBayTimeline {
	// Previews look ahead to the next celebration.
	const year = now.year + (now.month === 1 && now.day === 1 ? 0 : 1)
	const newYearsDay = Temporal.PlainDate.from({ day: 1, month: 1, year })
	const { sunrise, sunset } = getSunHours({ location, newYearsDay })

	return {
		event,
		midnight:
			newYearsDay.toZonedDateTime(getSystemTimeZone()).epochMilliseconds,
		sunrise: MIDNIGHT_HOUR + clamp(sunrise, 4, 10.5),
		sunset: clamp(sunset, 15, 22),
		year,
	}
}

export function getNewYearBayHour({
	timeline,
	timestamp,
}: {
	timeline: NewYearBayTimeline
	timestamp: number
}): { hour: number; isLive: boolean } {
	const hour = MIDNIGHT_HOUR + (timestamp - timeline.midnight) / HOUR_MS
	if (hour >= 0 && hour < TIMELINE_HOURS) return { hour, isLive: true }

	return {
		hour:
			timeline.event === SeasonalEventId.NewYearsEve
				? EVE_PREVIEW_HOUR
				: DAY_PREVIEW_HOUR,
		isLive: false,
	}
}

/** Progress runs from 0 at night to 1 in full daylight, which is never used. */
export function getNewYearBayLight({
	elapsed,
	hour,
	timeline,
}: {
	elapsed: number
	hour: number
	timeline: NewYearBayTimeline
}): { hasSun: boolean; progress: number } {
	const sunriseMinutes = (hour - timeline.sunrise) * 60
	if (sunriseMinutes < -DAWN_LEAD_MINUTES) {
		const duskStart = Math.min(14, timeline.sunset - 3)
		const darkness = smoothstep(
			(hour - duskStart) / (timeline.sunset + 0.9 - duskStart),
		)
		return { hasSun: false, progress: DUSK_PROGRESS * (1 - darkness) }
	}

	const progress = clamp(0.62 + sunriseMinutes / 105, 0, HELD_SUNRISE_PROGRESS)
	if (sunriseMinutes <= DAWN_SETTLED_MINUTES) return { hasSun: true, progress }

	// Later tabs replay the end of dawn before settling.
	return {
		hasSun: true,
		progress:
			0.3 + (progress - 0.3) * smoothstep(elapsed / DAWN_REPLAY_SECONDS),
	}
}

export function smoothstep(value: number): number {
	const progress = clamp(value)
	return progress * progress * (3 - 2 * progress)
}

const FALLBACK_SUN_HOURS = { sunrise: 7, sunset: 18 }

function getSunHours({
	location,
	newYearsDay,
}: {
	location?: SeasonalEventLocation
	newYearsDay: Temporal.PlainDate
}) {
	if (!location) return FALLBACK_SUN_HOURS

	try {
		// Read the sun in the saved location's own clock. Someone viewing it from
		// another timezone still sees morning in the morning.
		const timeZone = tzLookup(location.latitude, location.longitude)
		const observer = new Observer(location.latitude, location.longitude, 0)
		const findHour = (date: Temporal.PlainDate, direction: number) => {
			const start = date.toZonedDateTime(timeZone).epochMilliseconds
			const event = SearchRiseSet(
				Body.Sun,
				observer,
				direction,
				new Date(start),
				1,
			)
			return event ? (event.date.getTime() - start) / HOUR_MS : null
		}

		return {
			sunrise: findHour(newYearsDay, 1) ?? FALLBACK_SUN_HOURS.sunrise,
			sunset:
				findHour(newYearsDay.subtract({ days: 1 }), -1) ??
				FALLBACK_SUN_HOURS.sunset,
		}
	} catch {
		return FALLBACK_SUN_HOURS
	}
}
