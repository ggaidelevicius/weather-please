import {
	Body,
	EclipseKind,
	NextGlobalSolarEclipse,
	NextLunarEclipse,
	Observer,
	SearchGlobalSolarEclipse,
	SearchLunarEclipse,
	SearchMoonPhase,
	SearchRiseSet,
	Seasons,
} from 'astronomy-engine'
import { describe, expect, it } from 'vitest'

import { getSeasonalEventForDate } from '../seasonal-events-module'
import { Hemisphere, SeasonalEventId } from '../types'

const FIRST_YEAR = 2026
const LAST_YEAR = 2043
const YEARS = Array.from(
	{ length: LAST_YEAR - FIRST_YEAR + 1 },
	(_, index) => FIRST_YEAR + index,
)
const MECCA = new Observer(21.4225, 39.8262, 300)
const NEW_MOON = 0

describe('seasonal event dates', () => {
	it.each([
		[SeasonalEventId.SpringEquinox, 'mar_equinox', 'sep_equinox'],
		[SeasonalEventId.SummerSolstice, 'jun_solstice', 'dec_solstice'],
		[SeasonalEventId.AutumnEquinox, 'sep_equinox', 'mar_equinox'],
		[SeasonalEventId.WinterSolstice, 'dec_solstice', 'jun_solstice'],
	] as const)('marks %s on its UTC date', (id, northern, southern) => {
		const seasons = YEARS.map((year) => Seasons(year))
		expect(getActiveDates(id, Hemisphere.Northern)).toEqual(
			seasons.map((season) => getDate(season[northern].date)),
		)
		expect(getActiveDates(id, Hemisphere.Southern)).toEqual(
			seasons.map((season) => getDate(season[southern].date)),
		)
	})

	it('marks every total lunar eclipse', () => {
		const eclipseDates: string[] = []
		let eclipse = SearchLunarEclipse(new Date(`${FIRST_YEAR}-01-01`))
		while (eclipse.peak.date.getUTCFullYear() <= LAST_YEAR) {
			if (eclipse.kind === EclipseKind.Total) {
				eclipseDates.push(getDate(eclipse.peak.date))
			}
			eclipse = NextLunarEclipse(eclipse.peak)
		}
		expectOnlyNear(
			getActiveDates(SeasonalEventId.TotalLunarEclipse),
			eclipseDates,
		)
	})

	it('marks every total solar eclipse', () => {
		// Totality on this date only grazes the Earth, which the library calls partial.
		const eclipseDates = ['2043-04-09']
		let eclipse = SearchGlobalSolarEclipse(new Date(`${FIRST_YEAR}-01-01`))
		while (eclipse.peak.date.getUTCFullYear() <= LAST_YEAR) {
			if (eclipse.kind === EclipseKind.Total) {
				eclipseDates.push(getDate(eclipse.peak.date))
			}
			eclipse = NextGlobalSolarEclipse(eclipse.peak)
		}
		expectOnlyNear(
			getActiveDates(SeasonalEventId.TotalSolarEclipse),
			eclipseDates,
		)
	})

	it('marks Lunar New Year once a year, on the new moon in China', () => {
		const dates = getActiveDates(SeasonalEventId.LunarNewYear)
		expect(dates.map(getYear)).toEqual(YEARS)
		for (const date of dates) {
			expect(date.slice(5) >= '01-21' && date.slice(5) <= '02-21').toBe(true)
			expect(getDate(findNewMoonNear(date), 'Asia/Shanghai')).toBe(date)
		}
	})

	it.each([
		[SeasonalEventId.EidAlFitr, 1],
		[SeasonalEventId.EidAlAdha, 10],
	] as const)('marks %s by the Umm al-Qura calendar', (id, dayOfMonth) => {
		const dates = getActiveDates(id)
		// The Islamic year is about 11 days shorter, so one year has the event twice.
		expect(dates).toHaveLength(YEARS.length + 1)
		expect([...new Set(dates.map(getYear))]).toEqual(YEARS)
		for (const date of dates) {
			const monthStart = Temporal.PlainDate.from(date).subtract({
				days: dayOfMonth - 1,
			})
			expect(getUmmAlQuraMonthStart(monthStart.toString())).toBe(
				monthStart.toString(),
			)
		}
	})

	it('marks Hanukkah once a year, on the evening the first candle is lit', () => {
		const dates = getActiveDates(SeasonalEventId.Hanukkah)
		expect(dates.map(getYear)).toEqual(YEARS)
		for (const date of dates) {
			// Jewish days start at sunset, so 25 Kislev begins the evening before.
			const { day, monthCode } = Temporal.PlainDate.from(date)
				.add({ days: 1 })
				.withCalendar('hebrew')
			expect({ date, day, monthCode }).toEqual({
				date,
				day: 25,
				monthCode: 'M03',
			})
		}
	})

	it('shows Christmas when Hanukkah starts on the same day', () => {
		const date = Temporal.PlainDate.from('2035-12-25')
		expect(getSeasonalEventForDate({ date })?.id).toBe(
			SeasonalEventId.ChristmasDay,
		)
		expect(
			getSeasonalEventForDate({
				date,
				enabledEvents: new Set([SeasonalEventId.Hanukkah]),
			})?.id,
		).toBe(SeasonalEventId.Hanukkah)
	})

	it.each([
		SeasonalEventId.Diwali,
		SeasonalEventId.EarthDay,
		SeasonalEventId.Easter,
		SeasonalEventId.EventHorizonDay,
		SeasonalEventId.Holi,
	])('marks %s once a year', (id) => {
		expect(getActiveDates(id).map(getYear)).toEqual(YEARS)
	})
})

// The local date can be a day either side of the UTC date.
function expectOnlyNear(dates: string[], expected: string[]) {
	expect(dates).toEqual(expect.arrayContaining(expected))
	for (const date of dates) {
		expect(
			expected.some((day) => Math.abs(getDaysBetween(day, date)) <= 1),
		).toBe(true)
	}
}

function findNewMoonNear(date: string) {
	const start = Temporal.PlainDate.from(date).subtract({ days: 6 })
	const newMoon = SearchMoonPhase(NEW_MOON, new Date(start.toString()), 12)
	if (!newMoon) {
		throw new Error(`No new moon near ${date}`)
	}
	return newMoon.date
}

function getActiveDates(id: SeasonalEventId, hemisphere?: Hemisphere) {
	const enabledEvents = new Set([id])
	const dates: string[] = []
	let date = Temporal.PlainDate.from({ day: 1, month: 1, year: FIRST_YEAR })
	while (date.year <= LAST_YEAR) {
		if (getSeasonalEventForDate({ date, enabledEvents, hemisphere })) {
			dates.push(date.toString())
		}
		date = date.add({ days: 1 })
	}
	return dates
}

function getDate(date: Date, timeZone = 'UTC') {
	return Temporal.Instant.fromEpochMilliseconds(date.getTime())
		.toZonedDateTimeISO(timeZone)
		.toPlainDate()
		.toString()
}

function getDaysBetween(from: string, to: string) {
	return Temporal.PlainDate.from(from).until(to).days
}

// A month starts the day after the first evening in Mecca when the new moon has
// already happened and the Moon sets after the Sun.
function getUmmAlQuraMonthStart(near: string) {
	const newMoon = findNewMoonNear(near)
	let evening = Temporal.PlainDate.from(getDate(newMoon, 'Asia/Riyadh'))
	while (true) {
		const noon = new Date(`${evening.toString()}T09:00:00Z`)
		const sunset = SearchRiseSet(Body.Sun, MECCA, -1, noon, 1)
		const moonset = SearchRiseSet(Body.Moon, MECCA, -1, noon, 1)
		if (!sunset) {
			throw new Error(`No sunset on ${evening.toString()}`)
		}
		const isMoonUpAtSunset =
			moonset !== null &&
			moonset.date > sunset.date &&
			getDate(moonset.date, 'Asia/Riyadh') === evening.toString()
		evening = evening.add({ days: 1 })
		if (newMoon < sunset.date && isMoonUpAtSunset) {
			return evening.toString()
		}
	}
}

function getYear(date: string) {
	return Temporal.PlainDate.from(date).year
}
