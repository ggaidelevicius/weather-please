import type { ReactElement } from 'react'

import { Switch as HeadlessSwitch } from '@headlessui/react'
import { Trans } from '@lingui/react/macro'
import { IconPhoto, IconPower } from '@tabler/icons-react'
import { useEffect, useState } from 'react'

import type {
	SeasonalEvent,
	SeasonalEventOverride,
} from '../../seasonal-events/core/types'

import { getDateTime } from '../../../shared/lib/time'
import { SeasonalEventModal } from '../../../shared/ui/seasonal-event-modal'
import { Tooltip } from '../../../shared/ui/tooltip'
import { Hemisphere, SeasonalEventId } from '../../seasonal-events/core/types'
import { getMeteorShower } from '../../seasonal-events/meteor-showers/catalog'
import { LazyMeteorViewingGuide } from '../../seasonal-events/meteor-showers/lazy-viewing-guide'

export type SeasonalDaySettings = {
	enabledSeasonalEvents?: Set<SeasonalEventId>
	hemisphere: Hemisphere
	isSeasonalEventBackgroundEnabled: (eventId: SeasonalEventId) => boolean
	isSeasonalEventEnabled: (eventId: SeasonalEventId) => boolean
	observingLocation?: Readonly<{ latitude: number; longitude: number }>
	onToggleSeasonalEvent: (eventId: SeasonalEventId, enabled: boolean) => void
	onToggleSeasonalEventBackground: (
		eventId: SeasonalEventId,
		enabled: boolean,
	) => void
	seasonalEventOverride?: SeasonalEventOverride
	showSeasonalEvents: boolean
}

type SeasonalDayBadgeProps = Pick<
	SeasonalDaySettings,
	| 'hemisphere'
	| 'isSeasonalEventBackgroundEnabled'
	| 'isSeasonalEventEnabled'
	| 'observingLocation'
	| 'onToggleSeasonalEvent'
	| 'onToggleSeasonalEventBackground'
> & {
	date: Temporal.PlainDate
	event: SeasonalEvent
}

type UseSeasonalDayParams = Pick<
	SeasonalDaySettings,
	| 'enabledSeasonalEvents'
	| 'hemisphere'
	| 'seasonalEventOverride'
	| 'showSeasonalEvents'
> & {
	day: number
	timeZone?: string
}

export const useSeasonalDay = ({
	day,
	enabledSeasonalEvents,
	hemisphere,
	seasonalEventOverride,
	showSeasonalEvents,
	timeZone,
}: Readonly<UseSeasonalDayParams>): null | SeasonalEvent => {
	const [seasonalEvent, setSeasonalEvent] = useState<null | SeasonalEvent>(null)
	if (!showSeasonalEvents && seasonalEvent) {
		setSeasonalEvent(null)
	}

	useEffect(() => {
		if (!showSeasonalEvents) {
			return
		}

		let hasCanceled = false

		const resolveSeasonalEvent = async () => {
			try {
				const seasonalEvents = await loadSeasonalEventsModule()
				if (hasCanceled) {
					return
				}
				const nextSeasonalEvent = seasonalEvents.getSeasonalEventForDate({
					date: getDateTime({ timestamp: day * 1000, timeZone }).toPlainDate(),
					enabledEvents: enabledSeasonalEvents,
					hemisphere,
					seasonalEventOverride,
				})
				setSeasonalEvent(nextSeasonalEvent)
			} catch (error) {
				if (hasCanceled) {
					return
				}
				console.error('Failed to resolve seasonal event details', error)
				setSeasonalEvent(null)
			}
		}

		void resolveSeasonalEvent()

		return () => {
			hasCanceled = true
		}
	}, [
		day,
		enabledSeasonalEvents,
		hemisphere,
		seasonalEventOverride,
		showSeasonalEvents,
		timeZone,
	])

	return seasonalEvent
}

export const SeasonalDayBadge = ({
	date,
	event,
	hemisphere,
	isSeasonalEventBackgroundEnabled,
	isSeasonalEventEnabled,
	observingLocation,
	onToggleSeasonalEvent,
	onToggleSeasonalEventBackground,
}: Readonly<SeasonalDayBadgeProps>) => {
	const [isEventOpen, setIsEventOpen] = useState(false)
	const EventDetails = event.details ?? DefaultSeasonalEventDetails

	return (
		<>
			<Tooltip
				className="group/seasonal relative"
				label={renderSeasonalLabel(event.id)}
			>
				<button
					aria-expanded={isEventOpen}
					aria-haspopup="dialog"
					className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-dark-800/80 text-sm text-white/90 shadow-sm ring-1 ring-white/10 backdrop-blur-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
					onClick={() => setIsEventOpen(true)}
					type="button"
				>
					{/* Apple's emoji font pads small sizes on the right, so this draws the
					emoji large and scales it down to keep it centred. */}
					<span
						aria-hidden="true"
						className="scale-50 text-[28px] leading-none"
					>
						{getSeasonalEmoji({ eventId: event.id, hemisphere })}
					</span>
					<span className="sr-only">{renderSeasonalLabel(event.id)}</span>
				</button>
			</Tooltip>
			<SeasonalEventModal
				footerActions={
					<div className="flex items-center gap-4">
						<FooterSwitch
							icon={<IconPower size={17} />}
							isEnabled={isSeasonalEventEnabled(event.id)}
							label={<Trans>Show this event</Trans>}
							onToggle={(enabled) => onToggleSeasonalEvent(event.id, enabled)}
						/>
						<FooterSwitch
							icon={<IconPhoto size={17} />}
							isEnabled={isSeasonalEventBackgroundEnabled(event.id)}
							label={<Trans>Background</Trans>}
							onToggle={(enabled) =>
								onToggleSeasonalEventBackground(event.id, enabled)
							}
						/>
					</div>
				}
				isOpen={isEventOpen}
				onClose={() => setIsEventOpen(false)}
				title={renderSeasonalLabel(event.id)}
			>
				{getMeteorShower(event.id) && (
					<LazyMeteorViewingGuide
						date={date}
						eventId={event.id}
						latitude={observingLocation?.latitude ?? Number.NaN}
						longitude={observingLocation?.longitude ?? Number.NaN}
					/>
				)}
				<EventDetails />
			</SeasonalEventModal>
		</>
	)
}

type SeasonalEventsModule =
	typeof import('../../seasonal-events/core/seasonal-events-module')

let seasonalEventsModulePromise: null | Promise<SeasonalEventsModule> = null

const loadSeasonalEventsModule = () => {
	if (!seasonalEventsModulePromise) {
		seasonalEventsModulePromise =
			import('../../seasonal-events/core/seasonal-events-module')
	}

	return seasonalEventsModulePromise
}

const SEASONAL_EMOJI_BY_EVENT: Record<SeasonalEventId, string> = {
	[SeasonalEventId.AutumnEquinox]: '🍂',
	[SeasonalEventId.ChristmasDay]: '🎄',
	[SeasonalEventId.DayOfTheDead]: '💀',
	[SeasonalEventId.Diwali]: '🪔',
	[SeasonalEventId.EarthDay]: '🌍',
	[SeasonalEventId.Easter]: '🐣',
	[SeasonalEventId.EidAlAdha]: '🕋',
	[SeasonalEventId.EidAlFitr]: '🌙',
	[SeasonalEventId.EtaAquariids]: '💧',
	[SeasonalEventId.EventHorizonDay]: '🕳️',
	[SeasonalEventId.Geminids]: '🌠',
	[SeasonalEventId.Halloween]: '🎃',
	[SeasonalEventId.Hanukkah]: '🕎',
	[SeasonalEventId.Holi]: '🎨',
	[SeasonalEventId.Leonids]: '🦁',
	[SeasonalEventId.LunarNewYear]: '🧧',
	[SeasonalEventId.Lyrids]: '✨',
	[SeasonalEventId.NewYearsDay]: '🌅',
	[SeasonalEventId.NewYearsEve]: '🎆',
	[SeasonalEventId.Orionids]: '🔥',
	[SeasonalEventId.Perseids]: '☄️',
	[SeasonalEventId.Quadrantids]: '💫',
	[SeasonalEventId.SpringEquinox]: '🌸',
	[SeasonalEventId.SummerSolstice]: '🌞',
	[SeasonalEventId.TotalLunarEclipse]: '🌕',
	[SeasonalEventId.TotalSolarEclipse]: '🌑',
	[SeasonalEventId.ValentinesDay]: '❤',
	[SeasonalEventId.WinterSolstice]: '❄️',
}

const SEASONAL_LABEL_BY_EVENT: Record<SeasonalEventId, ReactElement> = {
	[SeasonalEventId.AutumnEquinox]: <Trans>Autumn Equinox</Trans>,
	[SeasonalEventId.ChristmasDay]: <Trans>Christmas Day</Trans>,
	[SeasonalEventId.DayOfTheDead]: <Trans>Day of the Dead</Trans>,
	[SeasonalEventId.Diwali]: <Trans>Diwali</Trans>,
	[SeasonalEventId.EarthDay]: <Trans>Earth Day</Trans>,
	[SeasonalEventId.Easter]: <Trans>Easter</Trans>,
	[SeasonalEventId.EidAlAdha]: <Trans>Eid al-Adha</Trans>,
	[SeasonalEventId.EidAlFitr]: <Trans>Eid al-Fitr</Trans>,
	[SeasonalEventId.EtaAquariids]: <Trans>Eta Aquariids Meteor Shower</Trans>,
	[SeasonalEventId.EventHorizonDay]: <Trans>Event Horizon Day</Trans>,
	[SeasonalEventId.Geminids]: <Trans>Geminids Meteor Shower</Trans>,
	[SeasonalEventId.Halloween]: <Trans>Halloween</Trans>,
	[SeasonalEventId.Hanukkah]: <Trans>Hanukkah</Trans>,
	[SeasonalEventId.Holi]: <Trans>Holi</Trans>,
	[SeasonalEventId.Leonids]: <Trans>Leonids Meteor Shower</Trans>,
	[SeasonalEventId.LunarNewYear]: <Trans>Lunar New Year</Trans>,
	[SeasonalEventId.Lyrids]: <Trans>Lyrids Meteor Shower</Trans>,
	[SeasonalEventId.NewYearsDay]: <Trans>New Year&apos;s Day</Trans>,
	[SeasonalEventId.NewYearsEve]: <Trans>New Year&apos;s Eve</Trans>,
	[SeasonalEventId.Orionids]: <Trans>Orionids Meteor Shower</Trans>,
	[SeasonalEventId.Perseids]: <Trans>Perseids Meteor Shower</Trans>,
	[SeasonalEventId.Quadrantids]: <Trans>Quadrantids Meteor Shower</Trans>,
	[SeasonalEventId.SpringEquinox]: <Trans>Spring Equinox</Trans>,
	[SeasonalEventId.SummerSolstice]: <Trans>Summer Solstice</Trans>,
	[SeasonalEventId.TotalLunarEclipse]: <Trans>Total Lunar Eclipse</Trans>,
	[SeasonalEventId.TotalSolarEclipse]: <Trans>Total Solar Eclipse</Trans>,
	[SeasonalEventId.ValentinesDay]: <Trans>Valentine&apos;s Day</Trans>,
	[SeasonalEventId.WinterSolstice]: <Trans>Winter Solstice</Trans>,
}

const getSeasonalEmoji = ({
	eventId,
	hemisphere,
}: {
	eventId: SeasonalEventId
	hemisphere: Hemisphere
}) =>
	eventId === SeasonalEventId.WinterSolstice &&
	hemisphere === Hemisphere.Southern
		? '🌧️'
		: SEASONAL_EMOJI_BY_EVENT[eventId]

const renderSeasonalLabel = (eventId: SeasonalEventId) =>
	SEASONAL_LABEL_BY_EVENT[eventId]

const DefaultSeasonalEventDetails = () => (
	<p>Details for this event are coming soon.</p>
)

interface FooterSwitchProps {
	icon: ReactElement
	isEnabled: boolean
	label: ReactElement
	onToggle: (enabled: boolean) => void
}

const FooterSwitch = ({
	icon,
	isEnabled,
	label,
	onToggle,
}: Readonly<FooterSwitchProps>) => (
	<Tooltip className="flex items-center gap-1.5" label={label}>
		<span aria-hidden className="text-dark-300">
			{icon}
		</span>
		<HeadlessSwitch
			checked={isEnabled}
			className="group inline-flex h-5 w-9 items-center rounded-full bg-dark-500/80 transition-[background-color] select-none focus:outline-2 focus:outline-offset-2 focus:outline-blue-500 data-checked:bg-blue-600/85"
			onChange={onToggle}
		>
			<span className="sr-only">{label}</span>
			<span className="size-3 translate-x-1 rounded-full bg-white transition group-data-checked:translate-x-5" />
		</HeadlessSwitch>
	</Tooltip>
)
