import { afterEach, describe, expect, it, vi } from 'vitest'

import { SeasonalEventId } from '../../core/types'
import {
	createNewYearBayTimeline,
	getNewYearBayHour,
	getNewYearBayLight,
	type NewYearBayEvent,
} from '../new-year-bay-clock'

const SYDNEY = { latitude: -33.87, longitude: 151.21 }
const LONDON = { latitude: 51.5, longitude: -0.12 }
const TROMSO = { latitude: 69.65, longitude: 18.96 }

afterEach(() => {
	vi.restoreAllMocks()
})

describe('New Year bay timeline', () => {
	it.each([
		['2026-09-20T12:00', 2027],
		['2026-12-31T23:59', 2027],
		['2027-01-01T00:00', 2027],
		['2027-01-02T00:00', 2028],
	])('celebrates the right year on %s', (dateTime, year) => {
		expect(createTimeline({ dateTime }).year).toBe(year)
	})

	it('reads sunrise and sunset in the saved location', () => {
		const sydney = createTimeline({ location: SYDNEY })
		expect(sydney.sunrise - 24).toBeCloseTo(5.8, 1)
		expect(sydney.sunset).toBeCloseTo(20.15, 1)
		const london = createTimeline({ location: LONDON })
		expect(london.sunrise - 24).toBeCloseTo(8.1, 1)
		expect(london.sunset).toBeCloseTo(16, 1)
	})

	it.each([
		['the location is unknown', undefined],
		['the sun never rises', TROMSO],
		['the location is invalid', { latitude: 999, longitude: 999 }],
	])('falls back to typical hours when %s', (_, location) => {
		expect(createTimeline({ location })).toMatchObject({
			sunrise: 31,
			sunset: 18,
		})
	})

	it('counts hours continuously across midnight', () => {
		const timeline = createTimeline({ dateTime: '2026-12-31T12:00' })
		const getHour = (dateTime: string) =>
			getNewYearBayHour({
				timeline,
				timestamp: atTime(dateTime).epochMilliseconds,
			})
		expect(getHour('2026-12-31T00:00')).toEqual({ hour: 0, isLive: true })
		expect(getHour('2026-12-31T23:30')).toEqual({ hour: 23.5, isLive: true })
		expect(getHour('2027-01-01T00:30')).toEqual({ hour: 24.5, isLive: true })
		expect(getHour('2027-01-02T00:00').isLive).toBe(false)
	})

	it.each([
		[SeasonalEventId.NewYearsEve, 24.4],
		[SeasonalEventId.NewYearsDay, 38],
	] as const)('previews %s at its best moment', (event, hour) => {
		const timeline = createTimeline({ dateTime: '2026-06-01T09:00', event })
		expect(
			getNewYearBayHour({
				timeline,
				timestamp: atTime('2026-06-01T09:00').epochMilliseconds,
			}),
		).toEqual({ hour, isLive: false })
	})
})

describe('New Year bay light', () => {
	const timeline = createTimeline({ location: SYDNEY })
	const getLight = (hour: number, elapsed = Infinity) =>
		getNewYearBayLight({ elapsed, hour, timeline })

	it('darkens through the eve and stays dark until dawn', () => {
		const evening = [12, 16, 18, 20, 21.1].map((hour) => getLight(hour))
		for (const [index, light] of evening.slice(1).entries()) {
			expect(light.progress).toBeLessThan(evening[index].progress)
		}
		expect(getLight(23.9)).toEqual({ hasSun: false, progress: 0 })
		expect(getLight(27).progress).toBe(0)
	})

	it('holds the sunrise for the rest of the day', () => {
		expect(getLight(timeline.sunrise).progress).toBeCloseTo(0.62)
		for (const hour of [32, 38, 47.9]) {
			expect(getLight(hour)).toEqual({ hasSun: true, progress: 0.74 })
		}
	})

	it('replays the end of dawn in a tab opened later', () => {
		expect(getLight(38, 0).progress).toBeCloseTo(0.3)
		expect(getLight(38, 3).progress).toBeCloseTo(0.52)
		expect(getLight(38, 6).progress).toBeCloseTo(0.74)
	})
})

function atTime(dateTime: string) {
	return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(
		Temporal.Now.timeZoneId(),
	)
}

function createTimeline({
	dateTime = '2026-12-31T12:00',
	event = SeasonalEventId.NewYearsEve,
	location,
}: {
	dateTime?: string
	event?: NewYearBayEvent
	location?: { latitude: number; longitude: number }
} = {}) {
	return createNewYearBayTimeline({ event, location, now: atTime(dateTime) })
}
