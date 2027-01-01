import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Config } from '../../model/config'

import { DailyArtId } from '../../../daily-art/model/daily-art'
import {
	HEMISPHERE_OVERRIDE_NONE,
	SEASONAL_BACKGROUND_AUTOMATIC,
	SEASONAL_BACKGROUND_DAILY_ART,
	SEASONAL_EVENT_OVERRIDE_NONE,
	SeasonalEventId,
} from '../../../seasonal-events/core/types'
import {
	ADD_SEASONAL_EVENT_BACKGROUND_SETTINGS_MIGRATION_ID,
	CONFIG_MIGRATION_STATE_STORAGE_KEY,
	CURRENT_CONFIG_VERSION,
	LEGACY_TO_2026_04_10_MIGRATION_ID,
	SPLIT_SEASONAL_TILE_GLOW_MIGRATION_ID,
	SWITCH_TO_CLOCK_LAYOUT_MIGRATION_ID,
} from '../../migrations/config-migrations'
import {
	BOOLEAN_CONFIG_DEFAULTS,
	SEASONAL_EVENT_BACKGROUND_BOOLEAN_SETTINGS,
} from '../../model/boolean-settings'
import { DashboardLayout } from '../../model/dashboard-layout'
import { SEASONAL_EVENT_TILE_GLOW_TOGGLE_KEY_BY_ID } from '../../model/seasonal-event-toggle-map'
import { TileIdentifier } from '../../model/tile-identifier'
import { TemperatureUnit, UnitSystem } from '../../model/unit-system'
import { useConfig } from '../use-config'

// Mock localStorage
const localStorageMock = (() => {
	let store: Record<string, string> = {}
	return {
		clear: () => {
			store = {}
		},
		get config() {
			return store.config || ''
		},
		set config(value: string) {
			store.config = value
		},
		getItem: (key: string) => store[key] || null,
		removeItem: (key: string) => {
			delete store[key]
		},
		setItem: (key: string, value: string) => {
			store[key] = value
		},
	}
})()

Object.defineProperty(window, 'localStorage', {
	value: localStorageMock,
})

// Mock i18n functions
vi.mock('../../../../shared/lib/i18n', () => ({
	changeLocalisation: vi.fn(),
	locales: {
		de: 'German',
		en: 'English',
		es: 'Spanish',
		fr: 'French',
	},
}))

// Mock helpers
vi.mock('../../../../shared/lib/helpers', () => ({
	mergeObjects: vi.fn((target, source) => ({ ...source, ...target })),
}))

const mockValidConfig: Config = {
	...BOOLEAN_CONFIG_DEFAULTS,
	calendarDaysToShow: 7,
	dailyArtSelection: Object.values(DailyArtId),
	dailyArtVividness: 50,
	dashboardLayout: DashboardLayout.Tiles,
	daysToRetrieve: '3',
	displayedReviewPrompt: false,
	hemisphereOverride: HEMISPHERE_OVERRIDE_NONE,
	identifier: TileIdentifier.Day,
	installed: 1640995200000,
	lang: 'en',
	lat: '40.7128',
	lon: '-74.0060',
	periodicLocationUpdate: false,
	seasonalBackground: SEASONAL_BACKGROUND_AUTOMATIC,
	seasonalEventOverride: SEASONAL_EVENT_OVERRIDE_NONE,
	showAlerts: true,
	showAutumnEquinoxEvent: true,
	showCalendarEvents: true,
	showChristmasEvent: true,
	showDayOfTheDeadEvent: true,
	showDiwaliEvent: true,
	showEarthDayEvent: true,
	showEasterEvent: true,
	showEidAlAdhaEvent: true,
	showEidAlFitrEvent: true,
	showEtaAquariidsEvent: true,
	showEventHorizonDayEvent: true,
	showGeminidsEvent: true,
	showHalloweenEvent: true,
	showHanukkahEvent: true,
	showHoliEvent: true,
	showLeonidsEvent: true,
	showLunarNewYearEvent: true,
	showLyridsEvent: true,
	showNewYearsEveEvent: true,
	showNewYearsEvent: true,
	showOrionidsEvent: true,
	showPerseidsEvent: true,
	showPrecipitationAlerts: true,
	showQuadrantidsEvent: true,
	showSeasonalEvents: true,
	showSpringEquinoxEvent: true,
	showSummerSolsticeEvent: true,
	showTotalLunarEclipseEvent: true,
	showTotalSolarEclipseEvent: true,
	showUvAlerts: true,
	showValentinesEvent: true,
	showVisibilityAlerts: true,
	showWindAlerts: true,
	showWinterSolsticeEvent: true,
	spoofCalendarEvents: false,
	temperatureUnit: TemperatureUnit.Celsius,
	unitSystem: UnitSystem.Metric,
	useAirQualityUvOverride: false,
	useCompactAlerts: true,
}

const readMigrationState = () =>
	JSON.parse(
		localStorageMock.getItem(CONFIG_MIGRATION_STATE_STORAGE_KEY) || '{}',
	)

describe('useConfig - Core Functionality', () => {
	beforeEach(() => {
		vi.clearAllMocks()
		localStorageMock.clear()
	})

	it('initializes with default state', () => {
		const { result } = renderHook(() => useConfig())

		expect(result.current.config).toEqual({
			...BOOLEAN_CONFIG_DEFAULTS,
			calendarDaysToShow: 7,
			dailyArtSelection: Object.values(DailyArtId),
			dailyArtVividness: 50,
			dashboardLayout: DashboardLayout.Clock,
			daysToRetrieve: '5',
			displayedReviewPrompt: false,
			hemisphereOverride: HEMISPHERE_OVERRIDE_NONE,
			identifier: TileIdentifier.Day,
			installed: expect.any(Number),
			lang: 'en',
			lat: '',
			lon: '',
			periodicLocationUpdate: false,
			seasonalBackground: SEASONAL_BACKGROUND_DAILY_ART,
			seasonalEventOverride: SEASONAL_EVENT_OVERRIDE_NONE,
			showAlerts: true,
			showAutumnEquinoxEvent: true,
			showCalendarEvents: true,
			showChristmasEvent: true,
			showDayOfTheDeadEvent: true,
			showDiwaliEvent: true,
			showEarthDayEvent: true,
			showEasterEvent: true,
			showEidAlAdhaEvent: true,
			showEidAlFitrEvent: true,
			showEtaAquariidsEvent: true,
			showEventHorizonDayEvent: true,
			showGeminidsEvent: true,
			showHalloweenEvent: true,
			showHanukkahEvent: true,
			showHoliEvent: true,
			showLeonidsEvent: true,
			showLunarNewYearEvent: true,
			showLyridsEvent: true,
			showNewYearsEveEvent: true,
			showNewYearsEvent: true,
			showOrionidsEvent: true,
			showPerseidsEvent: true,
			showPrecipitationAlerts: true,
			showQuadrantidsEvent: true,
			showSeasonalEvents: true,
			showSpringEquinoxEvent: true,
			showSummerSolsticeEvent: true,
			showTotalLunarEclipseEvent: true,
			showTotalSolarEclipseEvent: true,
			showUvAlerts: true,
			showValentinesEvent: true,
			showVisibilityAlerts: true,
			showWindAlerts: true,
			showWinterSolsticeEvent: true,
			spoofCalendarEvents: false,
			temperatureUnit: TemperatureUnit.Celsius,
			unitSystem: UnitSystem.Metric,
			useAirQualityUvOverride: false,
			useCompactAlerts: true,
		})

		expect(result.current.input).toEqual(result.current.config)
	})

	it('loads valid config from localStorage on mount', async () => {
		const validConfig = {
			...mockValidConfig,
			dashboardLayout: DashboardLayout.Dock,
		}
		localStorageMock.config = JSON.stringify(validConfig)

		const { result } = renderHook(() => useConfig())

		await waitFor(() => {
			expect(result.current.config).toEqual(validConfig)
			expect(result.current.input).toEqual(validConfig)
		})

		expect(JSON.parse(localStorageMock.config)).toMatchObject({
			configVersion: CURRENT_CONFIG_VERSION,
			...validConfig,
		})
		expect(readMigrationState()).toMatchObject({
			completedMigrationIds: [],
			currentVersion: CURRENT_CONFIG_VERSION,
			failedMigrationIds: [],
			skippedMigrationIds: [
				LEGACY_TO_2026_04_10_MIGRATION_ID,
				ADD_SEASONAL_EVENT_BACKGROUND_SETTINGS_MIGRATION_ID,
				SWITCH_TO_CLOCK_LAYOUT_MIGRATION_ID,
				SPLIT_SEASONAL_TILE_GLOW_MIGRATION_ID,
			],
		})
	})

	it('preserves disabled events when adding background preferences', async () => {
		const previousConfig = {
			...mockValidConfig,
			configVersion: '2026.04.10',
			showChristmasEvent: false,
		} as Record<string, unknown>
		for (const setting of SEASONAL_EVENT_BACKGROUND_BOOLEAN_SETTINGS) {
			delete previousConfig[setting.key]
		}
		localStorageMock.config = JSON.stringify(previousConfig)

		const { result } = renderHook(() => useConfig())

		await waitFor(() => {
			expect(result.current.config.showChristmasEvent).toBe(false)
			expect(result.current.config.showChristmasEventBackground).toBe(false)
			expect(result.current.config.showHoliEventBackground).toBe(true)
		})

		expect(readMigrationState()).toMatchObject({
			completedMigrationIds: [
				ADD_SEASONAL_EVENT_BACKGROUND_SETTINGS_MIGRATION_ID,
				SWITCH_TO_CLOCK_LAYOUT_MIGRATION_ID,
			],
			currentVersion: CURRENT_CONFIG_VERSION,
		})
	})

	it('adds automatic backgrounds to existing configs while preserving preferences', async () => {
		const previousConfig: Record<string, unknown> = {
			...mockValidConfig,
			configVersion: CURRENT_CONFIG_VERSION,
			lang: 'fr',
			showChristmasEvent: false,
			showChristmasEventBackground: false,
			showSeasonalEvents: false,
		}
		delete previousConfig.seasonalBackground
		localStorageMock.config = JSON.stringify(previousConfig)

		const { result } = renderHook(() => useConfig())
		const expectedPreferences = {
			lang: 'fr',
			seasonalBackground: SEASONAL_BACKGROUND_AUTOMATIC,
			showChristmasEvent: false,
			showChristmasEventBackground: false,
			showSeasonalEvents: false,
		}

		await waitFor(() => {
			expect(result.current.config).toMatchObject(expectedPreferences)
			expect(result.current.input).toMatchObject(expectedPreferences)
		})
		expect(JSON.parse(localStorageMock.config)).toMatchObject({
			...previousConfig,
			...expectedPreferences,
		})
	})

	it('moves a dashboard saved before layouts to clock and keeps its background', async () => {
		const previousConfig: Record<string, unknown> = {
			...mockValidConfig,
			configVersion: '2026.08.12',
		}
		delete previousConfig.dailyArtSelection
		delete previousConfig.dailyArtVividness
		delete previousConfig.dashboardLayout
		localStorageMock.config = JSON.stringify(previousConfig)

		const { result } = renderHook(() => useConfig())

		await waitFor(() =>
			expect(result.current.config).toMatchObject({
				dailyArtSelection: Object.values(DailyArtId),
				dailyArtVividness: 50,
				dashboardLayout: DashboardLayout.Clock,
				seasonalBackground: SEASONAL_BACKGROUND_AUTOMATIC,
			}),
		)
	})

	it('moves tiles to clock once, then keeps tiles if chosen again', async () => {
		localStorageMock.config = JSON.stringify({
			...mockValidConfig,
			configVersion: '2026.08.12',
			dashboardLayout: DashboardLayout.Tiles,
		})
		const { result, unmount } = renderHook(() => useConfig())

		await waitFor(() =>
			expect(result.current.config.dashboardLayout).toBe(DashboardLayout.Clock),
		)

		act(() => {
			result.current.handleChange('dashboardLayout', DashboardLayout.Tiles)
		})
		unmount()
		const { result: reloaded } = renderHook(() => useConfig())

		await waitFor(() => expect(reloaded.current.isHydrated).toBe(true))
		expect(reloaded.current.config.dashboardLayout).toBe(DashboardLayout.Tiles)
	})

	it.each([true, false])(
		'carries a tile glow setting of %s over to every event',
		async (showSeasonalTileGlow) => {
			const tileGlowKeys = Object.values(
				SEASONAL_EVENT_TILE_GLOW_TOGGLE_KEY_BY_ID,
			)
			const previousConfig: Record<string, unknown> = {
				...mockValidConfig,
				configVersion: '2026.12.25',
				showSeasonalTileGlow,
			}
			for (const key of tileGlowKeys) delete previousConfig[key]
			localStorageMock.config = JSON.stringify(previousConfig)

			const { result } = renderHook(() => useConfig())

			await waitFor(() => expect(result.current.isHydrated).toBe(true))
			expect(tileGlowKeys).toHaveLength(28)
			expect(tileGlowKeys.map((key) => result.current.config[key])).toEqual(
				tileGlowKeys.map(() => showSeasonalTileGlow),
			)
			expect(result.current.config.dashboardLayout).toBe(DashboardLayout.Tiles)
		},
	)

	it('keeps another layout that was already chosen', async () => {
		localStorageMock.config = JSON.stringify({
			...mockValidConfig,
			configVersion: '2026.08.12',
			dashboardLayout: DashboardLayout.SoftEdge,
		})

		const { result } = renderHook(() => useConfig())

		await waitFor(() => expect(result.current.isHydrated).toBe(true))
		expect(result.current.config.dashboardLayout).toBe(DashboardLayout.SoftEdge)
	})

	it('saves a fixed background and restores it after reloading', async () => {
		localStorageMock.config = JSON.stringify({
			...mockValidConfig,
			showSeasonalEvents: false,
		})
		const { result, unmount } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('seasonalBackground', SeasonalEventId.Holi)
		})

		expect(result.current.config.seasonalBackground).toBe(SeasonalEventId.Holi)
		expect(JSON.parse(localStorageMock.config)).toMatchObject({
			seasonalBackground: SeasonalEventId.Holi,
			showSeasonalEvents: false,
		})
		unmount()

		const { result: reloaded } = renderHook(() => useConfig())
		await waitFor(() => {
			expect(reloaded.current.config.seasonalBackground).toBe(
				SeasonalEventId.Holi,
			)
			expect(reloaded.current.input.seasonalBackground).toBe(
				SeasonalEventId.Holi,
			)
			expect(reloaded.current.config.showSeasonalEvents).toBe(false)
		})
	})

	it('keeps existing fixed backgrounds when adding the seasonal preference', async () => {
		const previousConfig: Record<string, unknown> = {
			...mockValidConfig,
			configVersion: CURRENT_CONFIG_VERSION,
			seasonalBackground: SeasonalEventId.Holi,
			showChristmasEventBackground: false,
		}
		delete previousConfig.shouldPreferSeasonalBackgrounds
		localStorageMock.config = JSON.stringify(previousConfig)

		const { result } = renderHook(() => useConfig())
		const expectedPreferences = {
			seasonalBackground: SeasonalEventId.Holi,
			shouldPreferSeasonalBackgrounds: false,
			showChristmasEventBackground: false,
		}

		await waitFor(() => {
			expect(result.current.config).toMatchObject(expectedPreferences)
			expect(result.current.input).toMatchObject(expectedPreferences)
		})
		expect(JSON.parse(localStorageMock.config)).toMatchObject({
			...previousConfig,
			...expectedPreferences,
		})
	})

	it.each([true, false])(
		'saves seasonal background preference %s and restores it after reloading',
		async (shouldPreferSeasonalBackgrounds) => {
			localStorageMock.config = JSON.stringify({
				...mockValidConfig,
				seasonalBackground: SeasonalEventId.Holi,
				shouldPreferSeasonalBackgrounds: !shouldPreferSeasonalBackgrounds,
			})
			const { result, unmount } = renderHook(() => useConfig())

			act(() => {
				result.current.handleChange(
					'shouldPreferSeasonalBackgrounds',
					shouldPreferSeasonalBackgrounds,
				)
			})

			const expectedPreferences = {
				seasonalBackground: SeasonalEventId.Holi,
				shouldPreferSeasonalBackgrounds,
			}
			expect(result.current.config).toMatchObject(expectedPreferences)
			expect(JSON.parse(localStorageMock.config)).toMatchObject(
				expectedPreferences,
			)
			unmount()

			const { result: reloaded } = renderHook(() => useConfig())
			await waitFor(() => {
				expect(reloaded.current.config).toMatchObject(expectedPreferences)
				expect(reloaded.current.input).toMatchObject(expectedPreferences)
			})
		},
	)

	it('enables air quality UV override for Australia when setting is missing', async () => {
		const legacyConfig = { ...mockValidConfig } as Record<string, unknown>
		delete legacyConfig.useAirQualityUvOverride
		legacyConfig.lat = '-31.8983'
		legacyConfig.lon = '115.9436'

		localStorageMock.config = JSON.stringify(legacyConfig)

		const { result } = renderHook(() => useConfig())

		await waitFor(() => {
			expect(result.current.config.useAirQualityUvOverride).toBe(true)
		})
	})

	it('migrates legacy useMetric preferences to temperature and other units', async () => {
		const legacyConfig = {
			...mockValidConfig,
			useMetric: false,
		} as Record<string, unknown>
		delete legacyConfig.temperatureUnit
		delete legacyConfig.unitSystem

		localStorageMock.config = JSON.stringify(legacyConfig)

		const { result } = renderHook(() => useConfig())

		await waitFor(() => {
			expect(result.current.config.temperatureUnit).toBe(
				TemperatureUnit.Fahrenheit,
			)
			expect(result.current.config.unitSystem).toBe(UnitSystem.Imperial)
		})

		expect(JSON.parse(localStorageMock.config)).toMatchObject({
			configVersion: CURRENT_CONFIG_VERSION,
			temperatureUnit: TemperatureUnit.Fahrenheit,
			unitSystem: UnitSystem.Imperial,
		})
		expect(readMigrationState()).toMatchObject({
			completedMigrationIds: [
				LEGACY_TO_2026_04_10_MIGRATION_ID,
				SWITCH_TO_CLOCK_LAYOUT_MIGRATION_ID,
			],
			currentVersion: CURRENT_CONFIG_VERSION,
			failedMigrationIds: [],
			skippedMigrationIds: [
				ADD_SEASONAL_EVENT_BACKGROUND_SETTINGS_MIGRATION_ID,
				SPLIT_SEASONAL_TILE_GLOW_MIGRATION_ID,
			],
		})
	})

	it('merges invalid config with defaults', async () => {
		const invalidConfig = {
			lang: 'en',
			lat: '40.7128',
			// Missing required fields
		}

		localStorageMock.config = JSON.stringify(invalidConfig)

		const { result } = renderHook(() => useConfig())

		// Should merge with defaults
		await waitFor(() => {
			expect(result.current.config).toMatchObject({
				lang: 'en',
				lat: '40.7128',
				lon: '', // Should be filled with default
				temperatureUnit: TemperatureUnit.Celsius,
				unitSystem: UnitSystem.Metric,
			})
		})
	})

	it('handles corrupted localStorage data gracefully', async () => {
		localStorageMock.config = 'invalid json'

		const { result } = renderHook(() => useConfig())

		// Should fall back to defaults
		await waitFor(() => {
			expect(result.current.config.lang).toBe('en')
			expect(result.current.config.lat).toBe('')
			expect(result.current.config.lon).toBe('')
		})
	})

	it('updates input state with handleChange', () => {
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('lang', 'es')
		})

		expect(result.current.input.lang).toBe('es')
		expect(result.current.config.lang).toBe('en') // Config should not change yet
	})

	it('trims string values in handleChange', () => {
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('lat', '  40.7128  ')
		})

		expect(result.current.input.lat).toBe('40.7128')
	})

	it('does not trim non-string values', () => {
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('unitSystem', UnitSystem.Imperial)
		})

		expect(result.current.input.unitSystem).toBe(UnitSystem.Imperial)
	})

	it('updates config with updateConfig', () => {
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.updateConfig({
				lang: 'fr',
				temperatureUnit: TemperatureUnit.Fahrenheit,
				unitSystem: UnitSystem.Imperial,
			})
		})

		expect(result.current.input.lang).toBe('fr')
		expect(result.current.input.temperatureUnit).toBe(
			TemperatureUnit.Fahrenheit,
		)
		expect(result.current.input.unitSystem).toBe(UnitSystem.Imperial)
	})

	it('updates config with setInput', () => {
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.setInput({
				...result.current.input,
				lang: 'de',
			})
		})

		expect(result.current.input.lang).toBe('de')
	})

	it('saves valid lat/lon to localStorage and updates config', () => {
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('lat', '40.7128')
			result.current.handleChange('lon', '-74.0060')
		})

		// Should save to localStorage and update config
		expect(localStorageMock.config).toBeTruthy()
		expect(JSON.parse(localStorageMock.config)).toMatchObject({
			configVersion: CURRENT_CONFIG_VERSION,
			lat: '40.7128',
			lon: '-74.0060',
		})
		expect(result.current.config.lat).toBe('40.7128')
		expect(result.current.config.lon).toBe('-74.0060')
	})

	it('accepts full-precision coordinates from geolocation', async () => {
		// GeolocationCoordinates.toString() is not limited to 6 decimal places,
		// so coordinates must persist and reload at any precision.
		const lat = '-37.81362759861221'
		const lon = '144.96305847167972'
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('lat', lat)
			result.current.handleChange('lon', lon)
		})

		expect(result.current.config.lat).toBe(lat)
		expect(result.current.config.lon).toBe(lon)
		expect(JSON.parse(localStorageMock.config)).toMatchObject({ lat, lon })

		const { result: reloaded } = renderHook(() => useConfig())
		await waitFor(() => {
			expect(reloaded.current.config.lat).toBe(lat)
			expect(reloaded.current.config.lon).toBe(lon)
		})
	})

	it('does not save invalid lat/lon coordinates', () => {
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('lat', 'invalid')
			result.current.handleChange('lon', 'invalid')
		})

		// Should not save invalid coordinates
		expect(localStorageMock.config).toBe('')
		expect(result.current.config.lat).toBe('')
		expect(result.current.config.lon).toBe('')
	})

	it('validates latitude range correctly', () => {
		const { result } = renderHook(() => useConfig())

		// Test valid latitudes
		const validLatitudes = ['0', '45.123', '90', '-90', '89.999999']
		validLatitudes.forEach((lat) => {
			act(() => {
				result.current.handleChange('lat', lat)
				result.current.handleChange('lon', '0')
			})
			expect(result.current.config.lat).toBe(lat)
		})

		// Test invalid latitudes
		const invalidLatitudes = ['91', '-91', '180', 'abc']
		invalidLatitudes.forEach((lat) => {
			act(() => {
				result.current.handleChange('lat', lat)
				result.current.handleChange('lon', '0')
			})
			// Invalid coordinates should not update the config
			expect(result.current.config.lat).toBe('89.999999') // Should keep previous valid value
		})
	})

	it('validates longitude range correctly', () => {
		const { result } = renderHook(() => useConfig())

		// Test valid longitudes
		const validLongitudes = ['0', '45.123', '180', '-180', '179.999999']
		validLongitudes.forEach((lon) => {
			act(() => {
				result.current.handleChange('lat', '0')
				result.current.handleChange('lon', lon)
			})
			expect(result.current.config.lon).toBe(lon)
		})

		// Test invalid longitudes
		const invalidLongitudes = ['181', '-181', '360', 'xyz']
		invalidLongitudes.forEach((lon) => {
			act(() => {
				result.current.handleChange('lat', '0')
				result.current.handleChange('lon', lon)
			})
			// Invalid coordinates should not update the config
			expect(result.current.config.lon).toBe('179.999999') // Should keep previous valid value
		})
	})

	it('calls changeLocalisation when language changes', async () => {
		const { changeLocalisation } = await import('../../../../shared/lib/i18n')
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('lang', 'es')
		})

		expect(changeLocalisation).toHaveBeenCalledWith('es')
	})

	it('handles multiple rapid config changes', () => {
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('lang', 'es')
			result.current.handleChange('temperatureUnit', TemperatureUnit.Fahrenheit)
			result.current.handleChange('unitSystem', UnitSystem.Imperial)
			result.current.handleChange('daysToRetrieve', '5')
		})

		expect(result.current.input.lang).toBe('es')
		expect(result.current.input.temperatureUnit).toBe(
			TemperatureUnit.Fahrenheit,
		)
		expect(result.current.input.unitSystem).toBe(UnitSystem.Imperial)
		expect(result.current.input.daysToRetrieve).toBe('5')
	})

	it('preserves existing values when updating partial config', () => {
		const { result } = renderHook(() => useConfig())

		act(() => {
			result.current.handleChange('lang', 'fr')
			result.current.handleChange('temperatureUnit', TemperatureUnit.Fahrenheit)
			result.current.handleChange('unitSystem', UnitSystem.Imperial)
		})

		act(() => {
			result.current.updateConfig({ daysToRetrieve: '7' })
		})

		expect(result.current.input.lang).toBe('fr')
		expect(result.current.input.temperatureUnit).toBe(
			TemperatureUnit.Fahrenheit,
		)
		expect(result.current.input.unitSystem).toBe(UnitSystem.Imperial)
		expect(result.current.input.daysToRetrieve).toBe('7')
	})

	it('merges edits from two open tabs even before a storage event arrives', () => {
		localStorageMock.config = JSON.stringify(mockValidConfig)
		const first = renderHook(useConfig)
		const second = renderHook(useConfig)
		act(() =>
			first.result.current.handleChange(
				'temperatureUnit',
				TemperatureUnit.Fahrenheit,
			),
		)
		act(() => second.result.current.handleChange('lang', 'de'))
		const expected = { lang: 'de', temperatureUnit: TemperatureUnit.Fahrenheit }
		expect(JSON.parse(localStorageMock.config)).toMatchObject(expected)
		expect(second.result.current.config).toMatchObject(expected)

		act(() =>
			window.dispatchEvent(new StorageEvent('storage', { key: 'config' })),
		)
		expect(first.result.current.input).toMatchObject(expected)
	})

	it('syncs saved fields while preserving an unfinished coordinate edit', () => {
		localStorageMock.config = JSON.stringify(mockValidConfig)
		const first = renderHook(useConfig)
		const second = renderHook(useConfig)
		act(() => first.result.current.handleChange('lat', '-'))
		act(() => second.result.current.handleChange('daysToRetrieve', '5'))
		act(() =>
			window.dispatchEvent(new StorageEvent('storage', { key: 'config' })),
		)
		expect(first.result.current.input).toMatchObject({
			daysToRetrieve: '5',
			lat: '-',
		})
		expect(first.result.current.config).toMatchObject({
			daysToRetrieve: '5',
			lat: mockValidConfig.lat,
		})
		act(() => first.result.current.handleChange('lat', '-32'))
		expect(JSON.parse(localStorageMock.config)).toMatchObject({
			daysToRetrieve: '5',
			lat: '-32',
		})
	})

	it('keeps the latest valid edit while waiting for the settings lock', async () => {
		localStorageMock.config = JSON.stringify({
			...mockValidConfig,
			configVersion: CURRENT_CONFIG_VERSION,
		})
		const waiting: (() => void)[] = []
		const locks = {
			request: vi.fn(
				(_key: string, _options: unknown, callback: () => void) =>
					new Promise<void>((resolve) =>
						waiting.push(() => {
							callback()
							resolve()
						}),
					),
			),
		}
		const original = Object.getOwnPropertyDescriptor(navigator, 'locks')
		Object.defineProperty(navigator, 'locks', {
			configurable: true,
			value: locks,
		})
		try {
			const first = renderHook(useConfig)
			const second = renderHook(useConfig)
			act(() => {
				first.result.current.handleChange(
					'temperatureUnit',
					TemperatureUnit.Fahrenheit,
				)
				second.result.current.handleChange('lang', 'de')
				first.result.current.handleChange('daysToRetrieve', '6')
				first.result.current.handleChange('lat', '-')
			})
			expect(locks.request).toHaveBeenCalled()
			await act(async () => {
				for (const grant of waiting) grant()
			})
			const expected = {
				daysToRetrieve: '6',
				lang: 'de',
				temperatureUnit: TemperatureUnit.Fahrenheit,
			}
			expect(JSON.parse(localStorageMock.config)).toMatchObject(expected)
			act(() =>
				window.dispatchEvent(new StorageEvent('storage', { key: 'config' })),
			)
			expect(first.result.current.input).toMatchObject({
				...expected,
				lat: '-',
			})
		} finally {
			if (original) Object.defineProperty(navigator, 'locks', original)
			else Reflect.deleteProperty(navigator, 'locks')
		}
	})

	it('handles edge case coordinates', () => {
		const { result } = renderHook(() => useConfig())

		// Test edge cases that should be valid
		const edgeCases = [
			{ lat: '0', lon: '0' },
			{ lat: '90.0', lon: '180.0' },
			{ lat: '-90.0', lon: '-180.0' },
			{ lat: '45.123456', lon: '123.654321' },
		]

		edgeCases.forEach(({ lat, lon }) => {
			act(() => {
				result.current.handleChange('lat', lat)
				result.current.handleChange('lon', lon)
			})
			expect(result.current.config.lat).toBe(lat)
			expect(result.current.config.lon).toBe(lon)
		})
	})

	it('maintains consistent state between config and input', () => {
		const { result } = renderHook(() => useConfig())

		// Initially should be the same
		expect(result.current.config).toEqual(result.current.input)

		// After valid coordinate change, should sync
		act(() => {
			result.current.handleChange('lat', '40.7128')
			result.current.handleChange('lon', '-74.0060')
		})

		expect(result.current.config.lat).toBe('40.7128')
		expect(result.current.config.lon).toBe('-74.0060')
		expect(result.current.input.lat).toBe('40.7128')
		expect(result.current.input.lon).toBe('-74.0060')
	})
})
