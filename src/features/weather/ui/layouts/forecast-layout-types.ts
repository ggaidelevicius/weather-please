import type { ReactNode, RefObject } from 'react'

import type { Fade } from '../../../../shared/ui/layout-fade'
import type { CalendarAccountSummary } from '../../../integrations/hooks/use-calendar-connection'
import type { CalendarEvent } from '../../../integrations/model/calendar-event'
import type { TileIdentifier } from '../../../settings/model/tile-identifier'
import type {
	TemperatureUnit,
	UnitSystem,
} from '../../../settings/model/unit-system'
import type { ForecastDay } from '../../model/forecast-day'
import type { SeasonalDaySettings } from '../seasonal-day-badge'

export type ForecastLayoutProps = {
	accounts: CalendarAccountSummary[]
	days: ForecastDay[]
	events: CalendarEvent[]
	/** For each part to take itself, because a fade around glass stops its blur. */
	fade: Fade
	/** The setup panel's glass, which a layout made of glass takes over. */
	glassOriginRef?: RefObject<HTMLDivElement | null>
	identifier: TileIdentifier
	isLoadingEvents?: boolean
	locale: string
	location?: ReactNode
	seasonalDaySettings: SeasonalDaySettings
	temperatureUnit: TemperatureUnit
	unitSystem: UnitSystem
}
