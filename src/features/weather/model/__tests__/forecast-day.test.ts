import { afterEach, expect, it, vi } from 'vitest'

import { createPendingDays, hasWeather } from '../forecast-day'

afterEach(() => vi.restoreAllMocks())

it('starts each day at local midnight, across a daylight-saving change', () => {
	const timeZone = 'America/New_York'
	vi.spyOn(Temporal.Now, 'timeZoneId').mockReturnValue(timeZone)
	const days = createPendingDays({
		count: 3,
		now: Temporal.ZonedDateTime.from(`2026-03-07T23:30[${timeZone}]`)
			.epochMilliseconds,
	})

	expect(days.some(hasWeather)).toBe(false)
	expect(
		days.map(({ day }) =>
			Temporal.Instant.fromEpochMilliseconds(day * 1000)
				.toZonedDateTimeISO(timeZone)
				.toPlainDateTime()
				.toString({ smallestUnit: 'minute' }),
		),
	).toEqual(['2026-03-07T00:00', '2026-03-08T00:00', '2026-03-09T00:00'])
})
