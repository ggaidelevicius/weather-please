export enum Hemisphere {
	Northern = 'northern',
	Southern = 'southern',
}

export enum SeasonalEventId {
	AutumnEquinox = 'autumn-equinox',
	ChristmasDay = 'christmas-day',
	DayOfTheDead = 'day-of-the-dead',
	Diwali = 'diwali',
	EarthDay = 'earth-day',
	Easter = 'easter',
	EidAlAdha = 'eid-al-adha',
	EidAlFitr = 'eid-al-fitr',
	EtaAquariids = 'eta-aquariids',
	EventHorizonDay = 'event-horizon-day',
	Geminids = 'geminids',
	Halloween = 'halloween',
	Hanukkah = 'hanukkah',
	Holi = 'holi',
	Leonids = 'leonids',
	LunarNewYear = 'lunar-new-year',
	Lyrids = 'lyrids',
	NewYearsDay = 'new-years-day',
	NewYearsEve = 'new-years-eve',
	Orionids = 'orionids',
	Perseids = 'perseids',
	Quadrantids = 'quadrantids',
	SpringEquinox = 'spring-equinox',
	SummerSolstice = 'summer-solstice',
	TotalLunarEclipse = 'total-lunar-eclipse',
	TotalSolarEclipse = 'total-solar-eclipse',
	ValentinesDay = 'valentines-day',
	WinterSolstice = 'winter-solstice',
}

export const SEASONAL_EVENT_OVERRIDE_NONE = 'none' as const

export const SEASONAL_BACKGROUND_AUTOMATIC = 'automatic' as const

export const SEASONAL_BACKGROUND_DAILY_ART = 'daily-art' as const

export const HEMISPHERE_OVERRIDE_NONE = 'none' as const

export type HemisphereOverride = Hemisphere | typeof HEMISPHERE_OVERRIDE_NONE

export type SeasonalBackground =
	| SeasonalEffectId
	| typeof SEASONAL_BACKGROUND_AUTOMATIC

/** Anything that can be drawn behind the dashboard. */
export type SeasonalEffectId =
	| SeasonalEventId
	| typeof SEASONAL_BACKGROUND_DAILY_ART

export type SeasonalEvent = {
	/** What to know about the event, as thoughts that are shown one at a time. */
	details: readonly MessageDescriptor[]
	id: SeasonalEventId
	isActive: (context: SeasonalEventContext) => boolean
	run: (context: SeasonalEventRunContext) => Promise<() => void>
	/** Replaces `tileAccent` where the southern background looks different. */
	southernTileAccent?: SeasonalEventTileAccent
	tileAccent?: SeasonalEventTileAccent
}

import type { MessageDescriptor } from '@lingui/core'

export type SeasonalEventContext = {
	date: Temporal.PlainDate
	hemisphere: Hemisphere
}

export type SeasonalEventLocation = {
	latitude: number
	longitude: number
}

export type SeasonalEventOverride =
	| SeasonalEventId
	| typeof SEASONAL_EVENT_OVERRIDE_NONE

export type SeasonalEventRunContext = {
	hemisphere: Hemisphere
	location?: SeasonalEventLocation
}

export type SeasonalEventTileAccent = {
	colors: readonly string[]
}
