import { z } from 'zod'

import { SeasonalEventId } from '../../seasonal-events/core/types'

enum BooleanSettingCategory {
	Alerts = 'alerts',
	Developer = 'developer',
	General = 'general',
	Integrations = 'integrations',
	Internal = 'internal',
	Seasonal = 'seasonal',
	SeasonalEvent = 'seasonal-event',
	SeasonalEventBackground = 'seasonal-event-background',
	SeasonalEventTileGlow = 'seasonal-event-tile-glow',
	Weather = 'weather',
}

type BooleanSettingDefinition = {
	category: BooleanSettingCategory
	defaultValue: boolean
	key: string
	seasonalEventId?: SeasonalEventId
}

const SEASONAL_EVENT_SETTING_DEFINITIONS = [
	{
		backgroundKey: 'showNewYearsEventBackground',
		eventKey: 'showNewYearsEvent',
		seasonalEventId: SeasonalEventId.NewYearsDay,
		tileGlowKey: 'showNewYearsEventTileGlow',
	},
	{
		backgroundKey: 'showNewYearsEveEventBackground',
		eventKey: 'showNewYearsEveEvent',
		seasonalEventId: SeasonalEventId.NewYearsEve,
		tileGlowKey: 'showNewYearsEveEventTileGlow',
	},
	{
		backgroundKey: 'showValentinesEventBackground',
		eventKey: 'showValentinesEvent',
		seasonalEventId: SeasonalEventId.ValentinesDay,
		tileGlowKey: 'showValentinesEventTileGlow',
	},
	{
		backgroundKey: 'showLunarNewYearEventBackground',
		eventKey: 'showLunarNewYearEvent',
		seasonalEventId: SeasonalEventId.LunarNewYear,
		tileGlowKey: 'showLunarNewYearEventTileGlow',
	},
	{
		backgroundKey: 'showEasterEventBackground',
		eventKey: 'showEasterEvent',
		seasonalEventId: SeasonalEventId.Easter,
		tileGlowKey: 'showEasterEventTileGlow',
	},
	{
		backgroundKey: 'showSpringEquinoxEventBackground',
		eventKey: 'showSpringEquinoxEvent',
		seasonalEventId: SeasonalEventId.SpringEquinox,
		tileGlowKey: 'showSpringEquinoxEventTileGlow',
	},
	{
		backgroundKey: 'showAutumnEquinoxEventBackground',
		eventKey: 'showAutumnEquinoxEvent',
		seasonalEventId: SeasonalEventId.AutumnEquinox,
		tileGlowKey: 'showAutumnEquinoxEventTileGlow',
	},
	{
		backgroundKey: 'showDiwaliEventBackground',
		eventKey: 'showDiwaliEvent',
		seasonalEventId: SeasonalEventId.Diwali,
		tileGlowKey: 'showDiwaliEventTileGlow',
	},
	{
		backgroundKey: 'showHoliEventBackground',
		eventKey: 'showHoliEvent',
		seasonalEventId: SeasonalEventId.Holi,
		tileGlowKey: 'showHoliEventTileGlow',
	},
	{
		backgroundKey: 'showEarthDayEventBackground',
		eventKey: 'showEarthDayEvent',
		seasonalEventId: SeasonalEventId.EarthDay,
		tileGlowKey: 'showEarthDayEventTileGlow',
	},
	{
		backgroundKey: 'showSummerSolsticeEventBackground',
		eventKey: 'showSummerSolsticeEvent',
		seasonalEventId: SeasonalEventId.SummerSolstice,
		tileGlowKey: 'showSummerSolsticeEventTileGlow',
	},
	{
		backgroundKey: 'showWinterSolsticeEventBackground',
		eventKey: 'showWinterSolsticeEvent',
		seasonalEventId: SeasonalEventId.WinterSolstice,
		tileGlowKey: 'showWinterSolsticeEventTileGlow',
	},
	{
		backgroundKey: 'showHalloweenEventBackground',
		eventKey: 'showHalloweenEvent',
		seasonalEventId: SeasonalEventId.Halloween,
		tileGlowKey: 'showHalloweenEventTileGlow',
	},
	{
		backgroundKey: 'showDayOfTheDeadEventBackground',
		eventKey: 'showDayOfTheDeadEvent',
		seasonalEventId: SeasonalEventId.DayOfTheDead,
		tileGlowKey: 'showDayOfTheDeadEventTileGlow',
	},
	{
		backgroundKey: 'showPerseidsEventBackground',
		eventKey: 'showPerseidsEvent',
		seasonalEventId: SeasonalEventId.Perseids,
		tileGlowKey: 'showPerseidsEventTileGlow',
	},
	{
		backgroundKey: 'showQuadrantidsEventBackground',
		eventKey: 'showQuadrantidsEvent',
		seasonalEventId: SeasonalEventId.Quadrantids,
		tileGlowKey: 'showQuadrantidsEventTileGlow',
	},
	{
		backgroundKey: 'showLyridsEventBackground',
		eventKey: 'showLyridsEvent',
		seasonalEventId: SeasonalEventId.Lyrids,
		tileGlowKey: 'showLyridsEventTileGlow',
	},
	{
		backgroundKey: 'showEtaAquariidsEventBackground',
		eventKey: 'showEtaAquariidsEvent',
		seasonalEventId: SeasonalEventId.EtaAquariids,
		tileGlowKey: 'showEtaAquariidsEventTileGlow',
	},
	{
		backgroundKey: 'showOrionidsEventBackground',
		eventKey: 'showOrionidsEvent',
		seasonalEventId: SeasonalEventId.Orionids,
		tileGlowKey: 'showOrionidsEventTileGlow',
	},
	{
		backgroundKey: 'showLeonidsEventBackground',
		eventKey: 'showLeonidsEvent',
		seasonalEventId: SeasonalEventId.Leonids,
		tileGlowKey: 'showLeonidsEventTileGlow',
	},
	{
		backgroundKey: 'showTotalSolarEclipseEventBackground',
		eventKey: 'showTotalSolarEclipseEvent',
		seasonalEventId: SeasonalEventId.TotalSolarEclipse,
		tileGlowKey: 'showTotalSolarEclipseEventTileGlow',
	},
	{
		backgroundKey: 'showTotalLunarEclipseEventBackground',
		eventKey: 'showTotalLunarEclipseEvent',
		seasonalEventId: SeasonalEventId.TotalLunarEclipse,
		tileGlowKey: 'showTotalLunarEclipseEventTileGlow',
	},
	{
		backgroundKey: 'showGeminidsEventBackground',
		eventKey: 'showGeminidsEvent',
		seasonalEventId: SeasonalEventId.Geminids,
		tileGlowKey: 'showGeminidsEventTileGlow',
	},
	{
		backgroundKey: 'showEidAlFitrEventBackground',
		eventKey: 'showEidAlFitrEvent',
		seasonalEventId: SeasonalEventId.EidAlFitr,
		tileGlowKey: 'showEidAlFitrEventTileGlow',
	},
	{
		backgroundKey: 'showEidAlAdhaEventBackground',
		eventKey: 'showEidAlAdhaEvent',
		seasonalEventId: SeasonalEventId.EidAlAdha,
		tileGlowKey: 'showEidAlAdhaEventTileGlow',
	},
	{
		backgroundKey: 'showHanukkahEventBackground',
		eventKey: 'showHanukkahEvent',
		seasonalEventId: SeasonalEventId.Hanukkah,
		tileGlowKey: 'showHanukkahEventTileGlow',
	},
	{
		backgroundKey: 'showChristmasEventBackground',
		eventKey: 'showChristmasEvent',
		seasonalEventId: SeasonalEventId.ChristmasDay,
		tileGlowKey: 'showChristmasEventTileGlow',
	},
	{
		backgroundKey: 'showEventHorizonDayEventBackground',
		eventKey: 'showEventHorizonDayEvent',
		seasonalEventId: SeasonalEventId.EventHorizonDay,
		tileGlowKey: 'showEventHorizonDayEventTileGlow',
	},
] as const

export const SEASONAL_EVENT_BOOLEAN_SETTINGS =
	SEASONAL_EVENT_SETTING_DEFINITIONS.map((setting) => ({
		category: BooleanSettingCategory.SeasonalEvent,
		defaultValue: true,
		key: setting.eventKey,
		seasonalEventId: setting.seasonalEventId,
	}))

export const SEASONAL_EVENT_BACKGROUND_BOOLEAN_SETTINGS =
	SEASONAL_EVENT_SETTING_DEFINITIONS.map((setting) => ({
		category: BooleanSettingCategory.SeasonalEventBackground,
		defaultValue: true,
		key: setting.backgroundKey,
		seasonalEventId: setting.seasonalEventId,
	}))

export const SEASONAL_EVENT_TILE_GLOW_BOOLEAN_SETTINGS =
	SEASONAL_EVENT_SETTING_DEFINITIONS.map((setting) => ({
		category: BooleanSettingCategory.SeasonalEventTileGlow,
		defaultValue: true,
		key: setting.tileGlowKey,
		seasonalEventId: setting.seasonalEventId,
	}))

export const BOOLEAN_SETTINGS = [
	{
		category: BooleanSettingCategory.Internal,
		defaultValue: false,
		key: 'displayedReviewPrompt',
	},
	{
		category: BooleanSettingCategory.Weather,
		defaultValue: false,
		key: 'periodicLocationUpdate',
	},
	{
		category: BooleanSettingCategory.General,
		defaultValue: true,
		key: 'showAlerts',
	},
	{
		category: BooleanSettingCategory.Integrations,
		defaultValue: true,
		key: 'showCalendarEvents',
	},
	{
		category: BooleanSettingCategory.Developer,
		defaultValue: false,
		key: 'spoofCalendarEvents',
	},
	{
		category: BooleanSettingCategory.Alerts,
		defaultValue: true,
		key: 'showUvAlerts',
	},
	{
		category: BooleanSettingCategory.Alerts,
		defaultValue: true,
		key: 'showWindAlerts',
	},
	{
		category: BooleanSettingCategory.Alerts,
		defaultValue: true,
		key: 'showVisibilityAlerts',
	},
	{
		category: BooleanSettingCategory.Alerts,
		defaultValue: true,
		key: 'showPrecipitationAlerts',
	},
	{
		category: BooleanSettingCategory.Alerts,
		defaultValue: true,
		key: 'useCompactAlerts',
	},
	{
		category: BooleanSettingCategory.Weather,
		defaultValue: false,
		key: 'useAirQualityUvOverride',
	},
	{
		category: BooleanSettingCategory.Seasonal,
		defaultValue: true,
		key: 'showSeasonalEvents',
	},
	{
		category: BooleanSettingCategory.Seasonal,
		defaultValue: true,
		key: 'shouldPreferSeasonalBackgrounds',
	},
	...SEASONAL_EVENT_BOOLEAN_SETTINGS,
	...SEASONAL_EVENT_BACKGROUND_BOOLEAN_SETTINGS,
	...SEASONAL_EVENT_TILE_GLOW_BOOLEAN_SETTINGS,
] as const satisfies ReadonlyArray<BooleanSettingDefinition>

type ObjectFromEntries<
	T extends ReadonlyArray<readonly [PropertyKey, unknown]>,
> = {
	[K in T[number] as K[0]]: Extract<T[number], readonly [K[0], unknown]>[1]
}

const fromEntries = <T extends ReadonlyArray<readonly [PropertyKey, unknown]>>(
	entries: T,
) => Object.fromEntries(entries) as ObjectFromEntries<T>

export type BooleanConfigKey = (typeof BOOLEAN_SETTINGS)[number]['key']

export const BOOLEAN_CONFIG_DEFAULTS = fromEntries(
	BOOLEAN_SETTINGS.map(
		(setting) => [setting.key, setting.defaultValue] as const,
	),
) as Record<BooleanConfigKey, boolean>

export const BOOLEAN_CONFIG_SCHEMA_SHAPE = fromEntries(
	BOOLEAN_SETTINGS.map((setting) => [setting.key, z.boolean()] as const),
) as Record<BooleanConfigKey, z.ZodBoolean>
