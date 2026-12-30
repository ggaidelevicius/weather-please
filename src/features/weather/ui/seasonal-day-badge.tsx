import type { I18n } from '@lingui/core'
import type { ReactElement, ReactNode } from 'react'

import { useLingui } from '@lingui/react'
import { Trans } from '@lingui/react/macro'
import { useEffect, useState } from 'react'

import type {
	SeasonalEvent,
	SeasonalEventOverride,
} from '../../seasonal-events/core/types'

import { getDateTime } from '../../../shared/lib/time'
import { Switch } from '../../../shared/ui/input'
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
	| 'showSeasonalEvents'
> & {
	className?: string
	date: Temporal.PlainDate
	event: null | SeasonalEvent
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
	className,
	date,
	event,
	hemisphere,
	isSeasonalEventBackgroundEnabled,
	isSeasonalEventEnabled,
	observingLocation,
	onToggleSeasonalEvent,
	onToggleSeasonalEventBackground,
	showSeasonalEvents,
}: Readonly<SeasonalDayBadgeProps>) => {
	const { i18n } = useLingui()
	// Kept apart from the day's event, so that hiding the event from its own details
	// leaves them open to change it back.
	const [openEvent, setOpenEvent] = useState<null | SeasonalEvent>(null)
	if (!showSeasonalEvents && openEvent) {
		setOpenEvent(null)
	}

	return (
		<>
			{event ? (
				<div className={className}>
					<Tooltip
						className="group/seasonal relative"
						label={renderSeasonalLabel(event.id)}
					>
						<button
							aria-expanded={openEvent !== null}
							aria-haspopup="dialog"
							className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-dark-800/80 text-sm text-white/90 shadow-sm ring-1 ring-white/10 backdrop-blur-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
							onClick={() => setOpenEvent(event)}
							type="button"
						>
							{/* Apple's emoji font pads small sizes on the right, so this
							draws the emoji large and scales it down to keep it centred. */}
							<span
								aria-hidden="true"
								className="scale-50 text-[28px] leading-none"
							>
								{getSeasonalEmoji({ eventId: event.id, hemisphere })}
							</span>
							<span className="sr-only">{renderSeasonalLabel(event.id)}</span>
						</button>
					</Tooltip>
				</div>
			) : null}
			<SeasonalEventModal
				footerActions={
					openEvent ? (
						<>
							<Switch
								checked={isSeasonalEventEnabled(openEvent.id)}
								label={<Trans>Show this event</Trans>}
								onChange={(enabled) =>
									onToggleSeasonalEvent(openEvent.id, enabled)
								}
							/>
							<Switch
								checked={isSeasonalEventBackgroundEnabled(openEvent.id)}
								isDisabled={!isSeasonalEventEnabled(openEvent.id)}
								label={<Trans>Background</Trans>}
								onChange={(enabled) =>
									onToggleSeasonalEventBackground(openEvent.id, enabled)
								}
							/>
						</>
					) : null
				}
				isOpen={openEvent !== null}
				onClose={() => setOpenEvent(null)}
				thoughts={openEvent ? getThoughts({ event: openEvent, i18n }) : []}
				title={openEvent ? renderSeasonalLabel(openEvent.id) : null}
			>
				{openEvent && getMeteorShower(openEvent.id) ? (
					<LazyMeteorViewingGuide
						date={date}
						eventId={openEvent.id}
						latitude={observingLocation?.latitude ?? Number.NaN}
						longitude={observingLocation?.longitude ?? Number.NaN}
					/>
				) : null}
			</SeasonalEventModal>
		</>
	)
}

const getThoughts = ({
	event,
	i18n,
}: Readonly<{ event: SeasonalEvent; i18n: I18n }>): ReactNode[] => [
	...event.details.map((detail) => i18n._(detail)),
	...(getMeteorShower(event.id) ? [METEOR_VIEWING_ADVICE] : []),
]

const METEOR_VIEWING_ADVICE = (
	<>
		<p>
			<Trans>
				Meteors can cross any part of the sky. Look roughly halfway up, away
				from the Moon, with a wide, open view.
			</Trans>
		</p>
		<p className="mx-auto mt-4 max-w-120 text-[13px]/[1.55] font-normal tracking-normal text-(--muted-text)">
			<Trans>
				Viewing times are an estimate near the usual peak, not a forecast. Check
				for cloud, and choose a dark spot away from lights.
			</Trans>
		</p>
	</>
)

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
