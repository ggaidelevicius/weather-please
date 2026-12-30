import type { ReactNode } from 'react'

import { useLingui } from '@lingui/react'
import { Trans } from '@lingui/react/macro'
import { IconChevronRight } from '@tabler/icons-react'
import { useId } from 'react'

import type { LocaleKey } from '../../../shared/lib/i18n'
import type { CalendarConnection } from '../../integrations/hooks/use-calendar-connection'
import type { Config } from '../model/config'
import type {
	SettingsSectionDefinition,
	SettingsSectionId,
} from './settings-types'

import { focusWithoutScrolling } from '../../../shared/lib/focus-without-scrolling'
import { locales } from '../../../shared/lib/i18n'
import { useIdentifiedLocation } from '../../location/hooks/use-identified-location'
import {
	SEASONAL_BACKGROUND_AUTOMATIC,
	SEASONAL_BACKGROUND_DAILY_ART,
} from '../../seasonal-events/core/types'
import { SEASONAL_EVENT_TOGGLE_KEY_BY_ID } from '../model/seasonal-event-toggle-map'
import { TemperatureUnit } from '../model/unit-system'
import { CALENDAR_PROVIDER_LABELS } from './sections/integrations-settings'
import { DASHBOARD_LAYOUT_LABELS } from './sections/layout-picker'
import {
	SEASONAL_EVENT_OPTION_LABELS,
	SEASONAL_EVENT_OPTIONS,
} from './sections/seasonal-settings'

/** Every section, each with what it is set to now. */
export const SettingsHome = ({
	calendarConnection,
	focusedSection,
	input,
	onSelect,
	sections,
}: Readonly<{
	calendarConnection: CalendarConnection
	/** The section just left, so the keyboard carries on from there. */
	focusedSection: null | SettingsSectionId
	input: Config
	onSelect: (section: SettingsSectionId) => void
	sections: readonly SettingsSectionDefinition[]
}>) => {
	const summaries: Record<SettingsSectionId, ReactNode> = {
		about: locales[input.lang].label,
		appearance: <AppearanceSummary input={input} />,
		developer: <Trans>Overrides</Trans>,
		integrations: (
			<CalendarSummary
				accounts={calendarConnection.accounts}
				locale={input.lang}
			/>
		),
		seasonal: <SeasonalSummary input={input} />,
		weather: <WeatherSummary input={input} />,
	}

	return (
		<ul className="-my-1.5 divide-y divide-white/7">
			{sections.map((section) => (
				<li key={section.id}>
					<SettingsHomeRow
						onClick={() => onSelect(section.id)}
						section={section}
						shouldFocus={section.id === focusedSection}
						summary={summaries[section.id]}
					/>
				</li>
			))}
		</ul>
	)
}

const SettingsHomeRow = ({
	onClick,
	section,
	shouldFocus,
	summary,
}: Readonly<{
	onClick: () => void
	section: SettingsSectionDefinition
	shouldFocus: boolean
	summary: ReactNode
}>) => {
	const titleId = useId()
	const summaryId = useId()

	return (
		<button
			aria-describedby={summaryId}
			aria-labelledby={titleId}
			className="group flex min-h-15.5 w-full cursor-pointer items-center gap-3.5 text-left text-white select-none focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-white"
			onClick={onClick}
			ref={shouldFocus ? focusWithoutScrolling : undefined}
			type="button"
		>
			<span className="shrink-0">{section.icon}</span>
			<span className="min-w-0 flex-1">
				<span className="block text-sm font-medium" id={titleId}>
					{section.title}
				</span>
				<span
					className="block truncate text-[13px] leading-4.5 text-(--muted-text)"
					id={summaryId}
				>
					{summary}
				</span>
			</span>
			<IconChevronRight
				aria-hidden
				className="shrink-0 text-white/40 transition-[color,translate] group-hover:translate-x-0.5 group-hover:text-white"
				size={18}
			/>
		</button>
	)
}

const getListSeparator = (locale: LocaleKey) =>
	locale === 'ja' || locale === 'zh' ? '、' : ', '

const AppearanceSummary = ({ input }: Readonly<{ input: Config }>) => {
	const { i18n } = useLingui()

	return (
		<>
			{i18n._(DASHBOARD_LAYOUT_LABELS[input.dashboardLayout])}
			{getListSeparator(input.lang)}
			{input.seasonalBackground === SEASONAL_BACKGROUND_DAILY_ART ? (
				<Trans>Daily art</Trans>
			) : input.seasonalBackground === SEASONAL_BACKGROUND_AUTOMATIC ? (
				<Trans>Automatic (seasonal)</Trans>
			) : (
				SEASONAL_EVENT_OPTION_LABELS[input.seasonalBackground]
			)}
		</>
	)
}

const WeatherSummary = ({ input }: Readonly<{ input: Config }>) => {
	const { label } = useIdentifiedLocation({
		lat: input.lat,
		locale: input.lang,
		lon: input.lon,
	})
	const days = Number(input.daysToRetrieve).toLocaleString(input.lang, {
		style: 'unit',
		unit: 'day',
		unitDisplay: 'long',
	})
	const unit = input.temperatureUnit === TemperatureUnit.Celsius ? '°C' : '°F'

	// The place comes last, because it can be long enough to be cut short.
	return [days, unit, label].filter(Boolean).join(getListSeparator(input.lang))
}

const SeasonalSummary = ({ input }: Readonly<{ input: Config }>) => {
	if (!input.showSeasonalEvents) return <Trans>Off</Trans>
	const total = SEASONAL_EVENT_OPTIONS.length
	const shown = SEASONAL_EVENT_OPTIONS.filter(
		(eventId) => input[SEASONAL_EVENT_TOGGLE_KEY_BY_ID[eventId]],
	).length

	return (
		<Trans>
			Showing {shown} of {total}
		</Trans>
	)
}

const CalendarSummary = ({
	accounts,
	locale,
}: Readonly<Pick<CalendarConnection, 'accounts'> & { locale: LocaleKey }>) =>
	accounts.length > 0 ? (
		[
			...new Set(
				accounts.map(({ provider }) => CALENDAR_PROVIDER_LABELS[provider]),
			),
		].join(getListSeparator(locale))
	) : (
		<Trans>Not connected</Trans>
	)
