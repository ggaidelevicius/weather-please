import { describe, expect, it } from 'vitest'

import {
	SEASONAL_BACKGROUND_AUTOMATIC,
	SEASONAL_BACKGROUND_DAILY_ART,
	SeasonalEventId,
} from '../../../seasonal-events/core/types'
import {
	configSchema,
	createDefaultConfig,
	hasValidCoordinates,
	repairConfig,
} from '../config'
import { DashboardLayout } from '../dashboard-layout'

describe('dashboard layout configuration', () => {
	it('defaults to clock', () => {
		expect(createDefaultConfig().dashboardLayout).toBe(DashboardLayout.Clock)
	})

	it.each(Object.values(DashboardLayout))(
		'accepts and preserves the %s layout',
		(dashboardLayout) => {
			const config = { ...createDefaultConfig(), dashboardLayout }

			expect(configSchema.safeParse(config).success).toBe(true)
			expect(repairConfig(config).dashboardLayout).toBe(dashboardLayout)
		},
	)

	it.each([undefined, null, 'unsupported-layout'])(
		'repairs the layout %s to clock without resetting preferences',
		(dashboardLayout) => {
			expect(
				repairConfig({
					...createDefaultConfig(),
					dashboardLayout,
					daysToRetrieve: '7',
				}),
			).toMatchObject({
				dashboardLayout: DashboardLayout.Clock,
				daysToRetrieve: '7',
			})
		},
	)
})

describe('seasonal background configuration', () => {
	it('defaults to daily art that gives way to seasonal scenes', () => {
		expect(createDefaultConfig().seasonalBackground).toBe(
			SEASONAL_BACKGROUND_DAILY_ART,
		)
		expect(createDefaultConfig().shouldPreferSeasonalBackgrounds).toBe(true)
	})

	it.each([SEASONAL_BACKGROUND_AUTOMATIC, ...Object.values(SeasonalEventId)])(
		'accepts and preserves the background %s',
		(seasonalBackground) => {
			const config = { ...createDefaultConfig(), seasonalBackground }

			expect(configSchema.safeParse(config).success).toBe(true)
			expect(repairConfig(config).seasonalBackground).toBe(seasonalBackground)
		},
	)

	it.each([undefined, null, 'true', 1])(
		'repairs invalid seasonal background preference %s while preserving the chosen style',
		(shouldPreferSeasonalBackgrounds) => {
			const config = {
				...createDefaultConfig(),
				seasonalBackground: SeasonalEventId.Holi,
				shouldPreferSeasonalBackgrounds,
				showChristmasEventBackground: false,
			}

			expect(configSchema.safeParse(config).success).toBe(false)
			expect(repairConfig(config)).toMatchObject({
				seasonalBackground: SeasonalEventId.Holi,
				shouldPreferSeasonalBackgrounds: false,
				showChristmasEventBackground: false,
			})
		},
	)

	it.each([undefined, null, '', 'unsupported-event', true])(
		'repairs invalid background %s to automatic without resetting preferences',
		(seasonalBackground) => {
			const config = {
				...createDefaultConfig(),
				seasonalBackground,
				showChristmasEvent: false,
				showChristmasEventBackground: false,
				showSeasonalEvents: false,
			}

			expect(configSchema.safeParse(config).success).toBe(false)
			expect(repairConfig(config)).toMatchObject({
				seasonalBackground: SEASONAL_BACKGROUND_AUTOMATIC,
				showChristmasEvent: false,
				showChristmasEventBackground: false,
				showSeasonalEvents: false,
			})
		},
	)
})

describe('repairConfig', () => {
	it.each([undefined, null, '80', -1, 101])(
		'repairs the daily art vividness %s to the middle',
		(dailyArtVividness) => {
			expect(
				repairConfig({ ...createDefaultConfig(), dailyArtVividness })
					.dailyArtVividness,
			).toBe(50)
		},
	)

	it.each([undefined, null, '3', 0, 2.5, 8])(
		'repairs the calendar range %s to a week',
		(calendarDaysToShow) => {
			expect(
				repairConfig({ ...createDefaultConfig(), calendarDaysToShow })
					.calendarDaysToShow,
			).toBe(7)
		},
	)

	it('repairs invalid fields while preserving valid preferences', () => {
		const config = repairConfig({
			daysToRetrieve: '900',
			installed: -1,
			lang: 'missing',
			lat: 123,
			lon: '115.8',
			showAlerts: 'false',
			showCalendarEvents: false,
			temperatureUnit: 'invalid',
			unknownField: 'ignored',
		})
		expect(config).toMatchObject({
			daysToRetrieve: '3',
			lang: 'en',
			lat: '',
			lon: '115.8',
			showAlerts: true,
			showCalendarEvents: false,
		})
		expect(config).not.toHaveProperty('unknownField')
		expect(configSchema.safeParse(config).success).toBe(true)
		expect(hasValidCoordinates(config)).toBe(false)
	})

	it('preserves supported coordinates without reducing precision', () => {
		const config = repairConfig({ lat: '-31.952300000001', lon: '180.0000' })
		expect(config.lat).toBe('-31.952300000001')
		expect(hasValidCoordinates(config)).toBe(true)
	})
})
