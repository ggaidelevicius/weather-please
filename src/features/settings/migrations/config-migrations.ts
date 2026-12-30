import { isLocationInAustralia } from '../../../shared/lib/location'
import { getCurrentInstant } from '../../../shared/lib/time'
import {
	SEASONAL_EVENT_BACKGROUND_BOOLEAN_SETTINGS,
	SEASONAL_EVENT_TILE_GLOW_BOOLEAN_SETTINGS,
} from '../model/boolean-settings'
import { DashboardLayout } from '../model/dashboard-layout'
import { SEASONAL_EVENT_TOGGLE_KEY_BY_ID } from '../model/seasonal-event-toggle-map'
import { TemperatureUnit, UnitSystem } from '../model/unit-system'

export const CONFIG_MIGRATION_STATE_STORAGE_KEY =
	'weather-please:config-migration-state'

const UNITS_CONFIG_VERSION = '2026.04.10' as const
const SEASONAL_BACKGROUNDS_CONFIG_VERSION = '2026.08.12' as const

const CLOCK_LAYOUT_CONFIG_VERSION = '2026.12.25' as const

export const CURRENT_CONFIG_VERSION = '2026.12.30' as const

export type ConfigMigrationState = {
	completedMigrationIds: string[]
	currentVersion: ConfigVersion
	failedMigrationIds: string[]
	lastRunAt: string
	skippedMigrationIds: string[]
}

export type ConfigMigrationStatus = 'completed' | 'failed' | 'skipped'

export type ConfigVersion = 'legacy' | KnownConfigVersion

type ConfigMigration = {
	fromVersion: ConfigVersion
	id: string
	migrate: (input: Record<string, unknown>) => ConfigMigrationResult
	toVersion: KnownConfigVersion
}

type ConfigMigrationResult = {
	nextConfig: Record<string, unknown>
	status: Exclude<ConfigMigrationStatus, 'failed'>
}

type KnownConfigVersion = (typeof KNOWN_CONFIG_VERSIONS)[number]

const KNOWN_CONFIG_VERSIONS = [
	UNITS_CONFIG_VERSION,
	SEASONAL_BACKGROUNDS_CONFIG_VERSION,
	CLOCK_LAYOUT_CONFIG_VERSION,
	CURRENT_CONFIG_VERSION,
] as const

export const LEGACY_TO_2026_04_10_MIGRATION_ID = 'legacy-to-2026.04.10'
export const ADD_SEASONAL_EVENT_BACKGROUND_SETTINGS_MIGRATION_ID =
	'add-seasonal-event-background-settings'
export const SWITCH_TO_CLOCK_LAYOUT_MIGRATION_ID = 'switch-to-clock-layout'
export const SPLIT_SEASONAL_TILE_GLOW_MIGRATION_ID = 'split-seasonal-tile-glow'

const isKnownConfigVersion = (value: unknown): value is KnownConfigVersion =>
	KNOWN_CONFIG_VERSIONS.some((version) => version === value)

const getConfigVersion = (input: Record<string, unknown>): ConfigVersion =>
	isKnownConfigVersion(input.configVersion) ? input.configVersion : 'legacy'

const getLegacyUnitPreferences = (input: Record<string, unknown>) => {
	if (!('useMetric' in input)) {
		return null
	}

	return input.useMetric === false
		? {
				temperatureUnit: TemperatureUnit.Fahrenheit,
				unitSystem: UnitSystem.Imperial,
			}
		: {
				temperatureUnit: TemperatureUnit.Celsius,
				unitSystem: UnitSystem.Metric,
			}
}

const legacyTo20260410Migration: ConfigMigration = {
	fromVersion: 'legacy',
	id: LEGACY_TO_2026_04_10_MIGRATION_ID,
	migrate: (input) => {
		// intentional removal via spread to drop deprecated property
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const { useMetric, ...rest } = input
		const legacyUnitPreferences = getLegacyUnitPreferences(input)
		const hasTemperatureUnit = typeof input.temperatureUnit === 'string'
		const hasUnitSystem = typeof input.unitSystem === 'string'
		const hasAirQualityOverride = 'useAirQualityUvOverride' in input
		const lat = typeof input.lat === 'string' ? input.lat : ''
		const lon = typeof input.lon === 'string' ? input.lon : ''
		const shouldEnableAirQualityUv =
			!hasAirQualityOverride &&
			Boolean(lat) &&
			Boolean(lon) &&
			isLocationInAustralia(lat, lon)
		const nextConfig = {
			...rest,
			...(hasTemperatureUnit
				? { temperatureUnit: input.temperatureUnit }
				: legacyUnitPreferences?.temperatureUnit
					? { temperatureUnit: legacyUnitPreferences.temperatureUnit }
					: undefined),
			...(hasUnitSystem
				? { unitSystem: input.unitSystem }
				: legacyUnitPreferences?.unitSystem
					? { unitSystem: legacyUnitPreferences.unitSystem }
					: undefined),
			...(shouldEnableAirQualityUv
				? { useAirQualityUvOverride: true }
				: undefined),
		}
		const didChangeSettings =
			legacyUnitPreferences !== null ||
			shouldEnableAirQualityUv ||
			!hasTemperatureUnit ||
			!hasUnitSystem ||
			'useMetric' in input

		return {
			nextConfig,
			status: didChangeSettings ? 'completed' : 'skipped',
		}
	},
	toVersion: UNITS_CONFIG_VERSION,
}

const addSeasonalEventBackgroundSettingsMigration: ConfigMigration = {
	fromVersion: UNITS_CONFIG_VERSION,
	id: ADD_SEASONAL_EVENT_BACKGROUND_SETTINGS_MIGRATION_ID,
	migrate: (input) => {
		let hasAddedSetting = false
		const nextConfig = { ...input }

		for (const setting of SEASONAL_EVENT_BACKGROUND_BOOLEAN_SETTINGS) {
			if (typeof input[setting.key] === 'boolean') {
				continue
			}

			const eventToggleKey =
				SEASONAL_EVENT_TOGGLE_KEY_BY_ID[setting.seasonalEventId]
			nextConfig[setting.key] =
				typeof input[eventToggleKey] === 'boolean'
					? input[eventToggleKey]
					: setting.defaultValue
			hasAddedSetting = true
		}

		return {
			nextConfig,
			status: hasAddedSetting ? 'completed' : 'skipped',
		}
	},
	toVersion: SEASONAL_BACKGROUNDS_CONFIG_VERSION,
}

/**
 * Moves everyone from the original tiles to the Clock layout once. Anyone who
 * goes back to tiles stays there, because their settings are then current.
 */
const switchToClockLayoutMigration: ConfigMigration = {
	fromVersion: SEASONAL_BACKGROUNDS_CONFIG_VERSION,
	id: SWITCH_TO_CLOCK_LAYOUT_MIGRATION_ID,
	migrate: (input) => {
		const hasChosenAnotherLayout =
			typeof input.dashboardLayout === 'string' &&
			input.dashboardLayout !== DashboardLayout.Tiles

		return hasChosenAnotherLayout
			? { nextConfig: input, status: 'skipped' }
			: {
					nextConfig: { ...input, dashboardLayout: DashboardLayout.Clock },
					status: 'completed',
				}
	},
	toVersion: CLOCK_LAYOUT_CONFIG_VERSION,
}

/** Carries the one tile glow setting over to every event. */
const splitSeasonalTileGlowMigration: ConfigMigration = {
	fromVersion: CLOCK_LAYOUT_CONFIG_VERSION,
	id: SPLIT_SEASONAL_TILE_GLOW_MIGRATION_ID,
	migrate: ({ showSeasonalTileGlow, ...input }) =>
		typeof showSeasonalTileGlow === 'boolean'
			? {
					nextConfig: {
						...input,
						...Object.fromEntries(
							SEASONAL_EVENT_TILE_GLOW_BOOLEAN_SETTINGS.map(({ key }) => [
								key,
								showSeasonalTileGlow,
							]),
						),
					},
					status: 'completed',
				}
			: { nextConfig: input, status: 'skipped' },
	toVersion: CURRENT_CONFIG_VERSION,
}

const CONFIG_MIGRATIONS: ConfigMigration[] = [
	legacyTo20260410Migration,
	addSeasonalEventBackgroundSettingsMigration,
	switchToClockLayoutMigration,
	splitSeasonalTileGlowMigration,
]

type MigrateConfigResult =
	| {
			config: null
			shouldPersist: false
			state: ConfigMigrationState
			success: false
	  }
	| {
			config: Record<string, unknown>
			shouldPersist: boolean
			state: ConfigMigrationState
			success: true
	  }

export const migrateConfig = ({
	input,
}: Readonly<{ input: unknown }>): MigrateConfigResult => {
	const nextConfig =
		typeof input === 'object' && input !== null ? { ...input } : {}
	let currentVersion = getConfigVersion(nextConfig)
	const startingVersion = currentVersion
	const completedMigrationIds: string[] = []
	const failedMigrationIds: string[] = []
	const skippedMigrationIds: string[] = []

	while (currentVersion !== CURRENT_CONFIG_VERSION) {
		const migration = CONFIG_MIGRATIONS.find(
			(candidate) => candidate.fromVersion === currentVersion,
		)

		if (!migration) {
			failedMigrationIds.push(`missing-migration:${currentVersion}`)
			return {
				config: null,
				shouldPersist: false,
				state: {
					completedMigrationIds,
					currentVersion,
					failedMigrationIds,
					lastRunAt: getCurrentInstant().toString({
						smallestUnit: 'millisecond',
					}),
					skippedMigrationIds,
				},
				success: false,
			}
		}

		try {
			const result = migration.migrate(nextConfig)
			if (result.status === 'completed') {
				completedMigrationIds.push(migration.id)
			} else {
				skippedMigrationIds.push(migration.id)
			}

			Object.assign(nextConfig, result.nextConfig, {
				configVersion: migration.toVersion,
			})
			currentVersion = migration.toVersion
		} catch {
			failedMigrationIds.push(migration.id)
			return {
				config: null,
				shouldPersist: false,
				state: {
					completedMigrationIds,
					currentVersion,
					failedMigrationIds,
					lastRunAt: getCurrentInstant().toString({
						smallestUnit: 'millisecond',
					}),
					skippedMigrationIds,
				},
				success: false,
			}
		}
	}

	return {
		config: nextConfig,
		shouldPersist:
			startingVersion !== CURRENT_CONFIG_VERSION ||
			completedMigrationIds.length > 0 ||
			skippedMigrationIds.length > 0,
		state: {
			completedMigrationIds,
			currentVersion,
			failedMigrationIds,
			lastRunAt: getCurrentInstant().toString({ smallestUnit: 'millisecond' }),
			skippedMigrationIds,
		},
		success: true,
	}
}
