import type { ReactNode } from 'react'

import { useLingui } from '@lingui/react'
import { Trans } from '@lingui/react/macro'
import { useId } from 'react'

import type { SeasonalEventId } from '../core/types'

import { getSystemTimeZone } from '../../../shared/lib/time'
import { getMeteorShower } from './catalog'
import { getMeteorViewingGuide } from './viewing'

type MeteorViewingGuideProps = {
	date: Temporal.PlainDate
	eventId: SeasonalEventId
	latitude: number
	longitude: number
}

type ViewingGuide = ReturnType<typeof getMeteorViewingGuide>

export function MeteorViewingGuide({
	date,
	eventId,
	latitude,
	longitude,
}: Readonly<MeteorViewingGuideProps>) {
	const { i18n } = useLingui()
	const headingId = useId()
	if (!getMeteorShower(eventId)) return null

	let content: ReactNode
	try {
		content = getGuideContent({
			date,
			eventId,
			latitude,
			locale: i18n.locale,
			longitude,
		})
	} catch {
		content = getUnavailableMessage('unavailable')
	}

	return (
		<section
			aria-labelledby={headingId}
			className="mx-auto max-w-140 text-sm/5 text-balance"
		>
			<h3 className="sr-only" id={headingId}>
				<Trans>Viewing from your location</Trans>
			</h3>
			{content}
		</section>
	)
}

function Fact({
	children,
	detail,
	label,
}: Readonly<{ children: ReactNode; detail: ReactNode; label: ReactNode }>) {
	return (
		<div>
			<dt className="text-[13px] text-(--muted-text)">{label}</dt>
			<dd className="mt-1 text-[13.5px]/5 font-medium tracking-[-0.02em] text-white sm:text-[15px]/5 sm:tracking-normal">
				{children}
			</dd>
			<dd className="mt-0.5 text-xs/4.5 text-(--muted-text) sm:text-[13px]/4.5">
				{detail}
			</dd>
		</div>
	)
}

function getGuideContent({
	date,
	eventId,
	latitude,
	locale,
	longitude,
}: MeteorViewingGuideProps & { locale: string }): ReactNode {
	const guide = getMeteorViewingGuide({ date, eventId, latitude, longitude })
	if (guide.status === 'out-of-season') {
		const shower = getMeteorShower(eventId)
		const peakLabel = shower
			? Temporal.PlainDate.from({
					day: shower.peakDay,
					month: shower.peakMonth,
					year: 2000,
				}).toLocaleString(locale, {
					day: 'numeric',
					month: 'long',
				})
			: null
		return (
			<>
				<p>
					<Trans>
						Local viewing guidance appears near this shower’s usual peak.
					</Trans>
				</p>
				{peakLabel ? (
					<p className="mt-1 text-[13px] text-(--muted-text)">
						<Trans>Usual peak: around {peakLabel}.</Trans>
					</p>
				) : null}
			</>
		)
	}
	if (guide.status !== 'available') {
		return getUnavailableMessage(guide.status)
	}

	const night = date.toLocaleString(locale, {
		day: 'numeric',
		month: 'short',
		weekday: 'short',
	})
	const nightLabel =
		guide.timeZone === getSystemTimeZone()
			? night
			: `${night} (${getTimeZoneName({ guide, locale })})`
	const altitude = new Intl.NumberFormat(locale, {
		maximumFractionDigits: 0,
	}).format(guide.radiantAltitude)
	const moonBrightness = new Intl.NumberFormat(locale, {
		maximumFractionDigits: 0,
		style: 'percent',
	}).format(guide.moonIllumination)

	return (
		<>
			<dl className="grid grid-cols-3 *:px-1 *:not-first:border-l *:not-first:border-white/14 sm:*:px-4">
				<Fact
					detail={<Trans>Night of {nightLabel}</Trans>}
					label={<Trans>When</Trans>}
				>
					{getWindowLabel({ guide, locale })}
				</Fact>
				<Fact
					detail={<Trans>{altitude}° above the horizon</Trans>}
					label={<Trans>Where</Trans>}
				>
					{getRadiantDirection(guide.radiantAzimuth)}
				</Fact>
				<Fact
					detail={getMoonVisibility(guide.moonVisibility)}
					label={<Trans>Moonlight</Trans>}
				>
					<Trans>{moonBrightness} lit</Trans>
				</Fact>
			</dl>
			{guide.hasTwilight ? (
				<p className="mt-4 text-[13px] text-(--muted-text)">
					<Trans>
						Twilight overlaps this window, so fainter meteors may be harder to
						see.
					</Trans>
				</p>
			) : null}
		</>
	)
}

function getMoonVisibility(
	visibility: Extract<ViewingGuide, { status: 'available' }>['moonVisibility'],
): ReactNode {
	switch (visibility) {
		case 'above':
			return <Trans>Up the whole time</Trans>
		case 'below':
			return <Trans>Below the horizon</Trans>
		case 'mixed':
			return <Trans>Up for part of the time</Trans>
	}
}

function getRadiantDirection(azimuth: number): ReactNode {
	const sector = Math.round((((azimuth % 360) + 360) % 360) / 45) % 8
	switch (sector) {
		case 0:
			return <Trans>Face north</Trans>
		case 1:
			return <Trans>Face north-east</Trans>
		case 2:
			return <Trans>Face east</Trans>
		case 3:
			return <Trans>Face south-east</Trans>
		case 4:
			return <Trans>Face south</Trans>
		case 5:
			return <Trans>Face south-west</Trans>
		case 6:
			return <Trans>Face west</Trans>
		default:
			return <Trans>Face north-west</Trans>
	}
}

function getTimeZoneName({
	guide,
	locale,
}: Readonly<{
	guide: Extract<ViewingGuide, { status: 'available' }>
	locale: string
}>): string {
	return (
		new Intl.DateTimeFormat(locale, {
			timeZone: guide.timeZone,
			timeZoneName: 'short',
		})
			.formatToParts(guide.referenceTime.epochMilliseconds)
			.find((part) => part.type === 'timeZoneName')?.value ?? guide.timeZone
	)
}

function getUnavailableMessage(
	status: Exclude<ViewingGuide['status'], 'available' | 'out-of-season'>,
): ReactNode {
	switch (status) {
		case 'no-darkness':
			return (
				<p>
					<Trans>
						The sky stays too bright for a useful viewing window at this
						location on this night.
					</Trans>
				</p>
			)
		case 'no-window':
			return (
				<p>
					<Trans>
						No useful local viewing window was found for this night.
					</Trans>
				</p>
			)
		case 'radiant-too-low':
			return (
				<p>
					<Trans>
						This shower’s radiant stays too low while your sky is dark for a
						useful viewing window on this night.
					</Trans>
				</p>
			)
		default:
			return (
				<p>
					<Trans>
						Local viewing guidance isn’t available for this location. Check that
						your selected weather location is correct.
					</Trans>
				</p>
			)
	}
}

function getWindowLabel({
	guide: { end, start, timeZone },
	locale,
}: Readonly<{
	guide: Extract<ViewingGuide, { status: 'available' }>
	locale: string
}>): string {
	const formatter = new Intl.DateTimeFormat(locale, {
		timeStyle: 'short',
		timeZone,
	})
	const isWithinOneDay = start
		.toZonedDateTimeISO(timeZone)
		.toPlainDate()
		.equals(end.toZonedDateTimeISO(timeZone).toPlainDate())

	// A range that passes midnight would add both dates to the times.
	return isWithinOneDay
		? formatter.formatRange(start.epochMilliseconds, end.epochMilliseconds)
		: `${formatter.format(start.epochMilliseconds)} – ${formatter.format(end.epochMilliseconds)}`
}
