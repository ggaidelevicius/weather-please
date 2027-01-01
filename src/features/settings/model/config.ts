import { z } from 'zod'

import type { LocaleKey } from '../../../shared/lib/i18n'

import { locales } from '../../../shared/lib/i18n'
import { getCurrentTimestamp } from '../../../shared/lib/time'
import { DailyArtId, MIDDLE_VIVIDNESS } from '../../daily-art/model/daily-art'
import { MAXIMUM_CALENDAR_DAYS } from '../../integrations/lib/calendar-window'
import {
	Hemisphere,
	HEMISPHERE_OVERRIDE_NONE,
	SEASONAL_BACKGROUND_AUTOMATIC,
	SEASONAL_BACKGROUND_DAILY_ART,
	SEASONAL_EVENT_OVERRIDE_NONE,
	SeasonalEventId,
} from '../../seasonal-events/core/types'
import { CURRENT_CONFIG_VERSION } from '../migrations/config-migrations'
import {
	BOOLEAN_CONFIG_DEFAULTS,
	BOOLEAN_CONFIG_SCHEMA_SHAPE,
} from './boolean-settings'
import { DashboardLayout } from './dashboard-layout'
import { TileIdentifier } from './tile-identifier'
import { TemperatureUnit, UnitSystem } from './unit-system'

// Coordinates come from `GeolocationCoordinates.toString()`, so any decimal
// precision must be accepted. Single source of truth shared with
// `hasValidCoordinates`.
const LATITUDE_PATTERN = /^[-+]?(90(\.0+)?|[1-8]?\d(\.\d+)?)$/
const LONGITUDE_PATTERN = /^[-+]?(180(\.0+)?|(1[0-7]\d|[1-9]?\d)(\.\d+)?)$/

export const configSchema = z.object({
	calendarDaysToShow: z.number().int().min(1).max(MAXIMUM_CALENDAR_DAYS),
	dailyArtSelection: z.array(z.enum(DailyArtId)).min(1),
	dailyArtVividness: z.number().min(0).max(100),
	dashboardLayout: z.enum(DashboardLayout),
	daysToRetrieve: z.string().regex(/^[1-9]$/),
	hemisphereOverride: z.union([
		z.literal(HEMISPHERE_OVERRIDE_NONE),
		z.enum(Hemisphere),
	]),
	identifier: z.enum(TileIdentifier),
	installed: z.number().nonnegative(),
	lang: z.enum(Object.keys(locales) as [LocaleKey, ...LocaleKey[]]),
	lat: z.union([z.literal(''), z.string().regex(LATITUDE_PATTERN)]),
	lon: z.union([z.literal(''), z.string().regex(LONGITUDE_PATTERN)]),
	seasonalBackground: z.union([
		z.literal(SEASONAL_BACKGROUND_AUTOMATIC),
		z.literal(SEASONAL_BACKGROUND_DAILY_ART),
		z.enum(SeasonalEventId),
	]),
	seasonalEventOverride: z.union([
		z.literal(SEASONAL_EVENT_OVERRIDE_NONE),
		z.enum(SeasonalEventId),
	]),
	temperatureUnit: z.enum(TemperatureUnit),
	unitSystem: z.enum(UnitSystem),
	...BOOLEAN_CONFIG_SCHEMA_SHAPE,
})

export const persistedConfigSchema = configSchema.extend({
	configVersion: z.literal(CURRENT_CONFIG_VERSION),
})

export type Config = z.infer<typeof configSchema>

export type PersistedConfig = z.infer<typeof persistedConfigSchema>

export const createDefaultConfig = (): Config => ({
	hemisphereOverride: HEMISPHERE_OVERRIDE_NONE,
	lang: 'en',
	lat: '',
	lon: '',
	seasonalBackground: SEASONAL_BACKGROUND_DAILY_ART,
	seasonalEventOverride: SEASONAL_EVENT_OVERRIDE_NONE,
	...BOOLEAN_CONFIG_DEFAULTS,
	calendarDaysToShow: MAXIMUM_CALENDAR_DAYS,
	dailyArtSelection: Object.values(DailyArtId),
	dailyArtVividness: MIDDLE_VIVIDNESS,
	dashboardLayout: DashboardLayout.Clock,
	daysToRetrieve: '5',
	identifier: TileIdentifier.Day,
	installed: getCurrentTimestamp(),
	temperatureUnit: TemperatureUnit.Celsius,
	unitSystem: UnitSystem.Metric,
})

export const hasValidCoordinates = ({
	lat,
	lon,
}: Pick<Config, 'lat' | 'lon'>): boolean =>
	LATITUDE_PATTERN.test(lat) && LONGITUDE_PATTERN.test(lon)

/**
 * What people had before these defaults changed. The new ones only reach new
 * installs, so an update never changes someone's dashboard.
 */
const EXISTING_INSTALL_DEFAULTS = {
	daysToRetrieve: '3',
	seasonalBackground: SEASONAL_BACKGROUND_AUTOMATIC,
	shouldPreferSeasonalBackgrounds: false,
} as const satisfies Partial<Config>

/** Fills in whatever a stored config is missing or has invalid. */
export const repairConfig = (input: Record<string, unknown>): Config => {
	const defaults = { ...createDefaultConfig(), ...EXISTING_INSTALL_DEFAULTS }
	const validFields: Record<string, unknown> = {}
	for (const [key, schema] of Object.entries(configSchema.shape)) {
		const result = schema.safeParse(input[key])
		if (result.success) validFields[key] = result.data
	}
	return configSchema.parse({ ...defaults, ...validFields })
}
