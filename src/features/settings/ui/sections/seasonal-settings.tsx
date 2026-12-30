import type { Icon } from '@tabler/icons-react'
import type { ReactNode } from 'react'

import { Switch as HeadlessSwitch } from '@headlessui/react'
import { Trans } from '@lingui/react/macro'
import {
	IconAlertTriangle,
	IconCalendarEvent,
	IconCalendarOff,
	IconPhoto,
	IconPhotoOff,
	IconSparkles2,
	IconSparkles2Off,
} from '@tabler/icons-react'
import { clsx } from 'clsx'
import { useId } from 'react'

import type { Config } from '../../model/config'
import type {
	SeasonalEventSection,
	SettingsContentProps,
} from '../settings-types'

import { Alert } from '../../../../shared/ui/alert'
import { AlertVariant } from '../../../../shared/ui/alert-variant'
import { Switch } from '../../../../shared/ui/input'
import { SeasonalEventId } from '../../../seasonal-events/core/types'
import { DashboardLayout } from '../../model/dashboard-layout'
import {
	SEASONAL_EVENT_BACKGROUND_TOGGLE_KEY_BY_ID,
	SEASONAL_EVENT_TILE_GLOW_TOGGLE_KEY_BY_ID,
	SEASONAL_EVENT_TOGGLE_KEY_BY_ID,
} from '../../model/seasonal-event-toggle-map'
import { SettingsSectionLayout, SettingsSubsection } from './section-layout'

export const SEASONAL_EVENT_OPTION_LABELS = {
	[SeasonalEventId.AutumnEquinox]: <Trans>Autumn Equinox</Trans>,
	[SeasonalEventId.ChristmasDay]: <Trans>Christmas Day</Trans>,
	[SeasonalEventId.DayOfTheDead]: <Trans>Day of the Dead</Trans>,
	[SeasonalEventId.Diwali]: <Trans>Diwali</Trans>,
	[SeasonalEventId.EarthDay]: <Trans>Earth Day</Trans>,
	[SeasonalEventId.Easter]: <Trans>Easter</Trans>,
	[SeasonalEventId.EidAlAdha]: <Trans>Eid al-Adha</Trans>,
	[SeasonalEventId.EidAlFitr]: <Trans>Eid al-Fitr</Trans>,
	[SeasonalEventId.EtaAquariids]: <Trans>Eta Aquariids meteor shower</Trans>,
	[SeasonalEventId.EventHorizonDay]: <Trans>Event Horizon Day</Trans>,
	[SeasonalEventId.Geminids]: <Trans>Geminids meteor shower</Trans>,
	[SeasonalEventId.Halloween]: <Trans>Halloween</Trans>,
	[SeasonalEventId.Hanukkah]: <Trans>Hanukkah</Trans>,
	[SeasonalEventId.Holi]: <Trans>Holi</Trans>,
	[SeasonalEventId.Leonids]: <Trans>Leonids meteor shower</Trans>,
	[SeasonalEventId.LunarNewYear]: <Trans>Lunar New Year</Trans>,
	[SeasonalEventId.Lyrids]: <Trans>Lyrids meteor shower</Trans>,
	[SeasonalEventId.NewYearsDay]: <Trans>New Year&apos;s Day</Trans>,
	[SeasonalEventId.NewYearsEve]: <Trans>New Year&apos;s Eve</Trans>,
	[SeasonalEventId.Orionids]: <Trans>Orionids meteor shower</Trans>,
	[SeasonalEventId.Perseids]: <Trans>Perseids meteor shower</Trans>,
	[SeasonalEventId.Quadrantids]: <Trans>Quadrantids meteor shower</Trans>,
	[SeasonalEventId.SpringEquinox]: <Trans>Spring Equinox</Trans>,
	[SeasonalEventId.SummerSolstice]: <Trans>Summer Solstice</Trans>,
	[SeasonalEventId.TotalLunarEclipse]: <Trans>Total lunar eclipse</Trans>,
	[SeasonalEventId.TotalSolarEclipse]: <Trans>Total solar eclipse</Trans>,
	[SeasonalEventId.ValentinesDay]: <Trans>Valentine&apos;s Day</Trans>,
	[SeasonalEventId.WinterSolstice]: <Trans>Winter Solstice</Trans>,
} as const satisfies Record<SeasonalEventId, ReactNode>

export const SEASONAL_EVENT_SECTIONS = [
	{
		eventIds: [
			SeasonalEventId.SpringEquinox,
			SeasonalEventId.SummerSolstice,
			SeasonalEventId.AutumnEquinox,
			SeasonalEventId.WinterSolstice,
			SeasonalEventId.EarthDay,
		],
		id: 'nature',
		title: <Trans>Seasons & nature</Trans>,
	},
	{
		eventIds: [
			SeasonalEventId.Quadrantids,
			SeasonalEventId.Lyrids,
			SeasonalEventId.EtaAquariids,
			SeasonalEventId.Orionids,
			SeasonalEventId.Leonids,
			SeasonalEventId.TotalSolarEclipse,
			SeasonalEventId.TotalLunarEclipse,
			SeasonalEventId.Perseids,
			SeasonalEventId.Geminids,
			SeasonalEventId.EventHorizonDay,
		],
		id: 'astronomy',
		title: <Trans>Astronomy</Trans>,
	},
	{
		eventIds: [
			SeasonalEventId.LunarNewYear,
			SeasonalEventId.Easter,
			SeasonalEventId.Diwali,
			SeasonalEventId.Holi,
			SeasonalEventId.EidAlFitr,
			SeasonalEventId.EidAlAdha,
			SeasonalEventId.Hanukkah,
			SeasonalEventId.ChristmasDay,
		],
		id: 'religious-cultural',
		title: <Trans>Religious & cultural</Trans>,
	},
	{
		eventIds: [
			SeasonalEventId.NewYearsEve,
			SeasonalEventId.NewYearsDay,
			SeasonalEventId.ValentinesDay,
			SeasonalEventId.Halloween,
			SeasonalEventId.DayOfTheDead,
		],
		id: 'other-holidays',
		title: <Trans>Other holidays</Trans>,
	},
] as const satisfies ReadonlyArray<SeasonalEventSection>

export const SEASONAL_EVENT_OPTIONS = SEASONAL_EVENT_SECTIONS.flatMap(
	(section) => section.eventIds,
)

export const SeasonalSettingsSection = ({
	handleChange,
	hasSoftwareRenderer,
	input,
}: Pick<
	SettingsContentProps,
	'handleChange' | 'hasSoftwareRenderer' | 'input'
>) => (
	<SettingsSectionLayout>
		<SettingsSubsection>
			<Switch
				checked={input.showSeasonalEvents}
				label={<Trans>Show seasonal events</Trans>}
				onChange={(checked) => handleChange('showSeasonalEvents', checked)}
			/>
			{input.showSeasonalEvents ? (
				<>
					{hasSoftwareRenderer ? (
						<Alert icon={IconAlertTriangle} variant={AlertVariant.InfoRed}>
							<Trans>
								Seasonal effects are disabled because your browser appears to be
								using a software renderer. Enable hardware acceleration to see
								these effects.
							</Trans>
						</Alert>
					) : null}
					<p
						aria-hidden
						className="flex flex-wrap gap-x-3.5 gap-y-1 pt-2 text-[13px] text-(--muted-text)"
					>
						<span className="flex items-center gap-1.5">
							<IconPhoto size={16} strokeWidth={1.75} />
							<Trans>Background</Trans>
						</span>
						{hasTiles(input) ? (
							<span className="flex items-center gap-1.5">
								<IconSparkles2 size={16} strokeWidth={1.75} />
								<Trans>Tile glow</Trans>
							</span>
						) : null}
						<span className="flex items-center gap-1.5">
							<IconCalendarEvent size={16} strokeWidth={1.75} />
							<Trans>Show this event</Trans>
						</span>
					</p>
				</>
			) : null}
		</SettingsSubsection>
		{input.showSeasonalEvents
			? SEASONAL_EVENT_SECTIONS.map((section) => (
					<SettingsSubsection key={section.id} title={section.title}>
						<ul>
							{section.eventIds.map((eventId) => (
								<SeasonalEventRow
									eventId={eventId}
									handleChange={handleChange}
									input={input}
									key={eventId}
								/>
							))}
						</ul>
					</SettingsSubsection>
				))
			: null}
	</SettingsSectionLayout>
)

// The glow surrounds a day's tile, so no other layout can show it.
const hasTiles = ({ dashboardLayout }: Readonly<Config>) =>
	dashboardLayout === DashboardLayout.Tiles

const SeasonalEventRow = ({
	eventId,
	handleChange,
	input,
}: Pick<SettingsContentProps, 'handleChange' | 'input'> & {
	eventId: SeasonalEventId
}) => {
	const labelId = useId()
	const backgroundKey = SEASONAL_EVENT_BACKGROUND_TOGGLE_KEY_BY_ID[eventId]
	const eventKey = SEASONAL_EVENT_TOGGLE_KEY_BY_ID[eventId]
	const tileGlowKey = SEASONAL_EVENT_TILE_GLOW_TOGGLE_KEY_BY_ID[eventId]
	const isEventShown = input[eventKey]

	return (
		<li>
			<div
				aria-labelledby={labelId}
				className={clsx(
					'-mr-2 flex min-h-9 items-center text-sm transition-colors',
					isEventShown ? 'text-white/82' : 'text-white/35',
				)}
				role="group"
			>
				<span className="flex-1" id={labelId}>
					{SEASONAL_EVENT_OPTION_LABELS[eventId]}
				</span>
				<IconSwitch
					checked={input[backgroundKey]}
					icon={IconPhoto}
					isDisabled={!isEventShown}
					offIcon={IconPhotoOff}
					onChange={(checked) => handleChange(backgroundKey, checked)}
				>
					<Trans>Background</Trans>
				</IconSwitch>
				{hasTiles(input) ? (
					<IconSwitch
						checked={input[tileGlowKey]}
						icon={IconSparkles2}
						isDisabled={!isEventShown}
						offIcon={IconSparkles2Off}
						onChange={(checked) => handleChange(tileGlowKey, checked)}
					>
						<Trans>Tile glow</Trans>
					</IconSwitch>
				) : null}
				<IconSwitch
					checked={isEventShown}
					icon={IconCalendarEvent}
					offIcon={IconCalendarOff}
					onChange={(checked) => handleChange(eventKey, checked)}
				>
					<Trans>Show this event</Trans>
				</IconSwitch>
			</div>
		</li>
	)
}

const IconSwitch = ({
	checked,
	children,
	icon,
	isDisabled = false,
	offIcon,
	onChange,
}: Readonly<{
	checked: boolean
	children: ReactNode
	icon: Icon
	isDisabled?: boolean
	offIcon: Icon
	onChange: (checked: boolean) => void
}>) => {
	const StateIcon = checked ? icon : offIcon

	return (
		<HeadlessSwitch
			checked={checked}
			className="grid size-9 cursor-pointer place-items-center rounded-[10px] text-white/35 transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white data-checked:text-white data-disabled:cursor-default data-disabled:bg-transparent data-disabled:text-white/20"
			disabled={isDisabled}
			onChange={onChange}
		>
			<StateIcon aria-hidden size={18} strokeWidth={1.75} />
			<span className="sr-only">{children}</span>
		</HeadlessSwitch>
	)
}
