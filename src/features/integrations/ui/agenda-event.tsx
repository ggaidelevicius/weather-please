import { Trans } from '@lingui/react/macro'
import { clsx } from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { useId, useState } from 'react'

import type { CalendarAccountSummary } from '../hooks/use-calendar-connection'
import type { CalendarEvent } from '../model/calendar-event'

import {
	CALENDAR_ACCOUNT_CATEGORY_STYLES,
	CalendarAccountCategory,
} from '../model/account-category'
import {
	getEventDurationLabel,
	getEventTimeLabel,
} from './calendar-event-labels'

// A two-line event for layouts that set the calendar directly on the scene.
// Selecting it opens whatever the full cards would show.
export const AgendaEvent = ({
	account,
	event,
	locale,
	now,
}: Readonly<{
	account: CalendarAccountSummary | undefined
	event: CalendarEvent
	locale: string
	now: number
}>) => {
	const detailsId = useId()
	const [isExpanded, setIsExpanded] = useState(false)
	const category = account?.category ?? CalendarAccountCategory.Personal
	const hasDetails = Boolean(
		event.description || event.location || event.webLink,
	)
	const durationLabel = getEventDurationLabel({ event, locale, now })
	const summary = (
		<>
			<span
				className={clsx(
					'block font-medium',
					isExpanded ? 'wrap-break-word' : 'truncate',
				)}
			>
				{event.subject || <Trans>Untitled event</Trans>}
			</span>
			<span className="block truncate text-[13px] leading-4.5 text-(--muted-text) tabular-nums">
				{getEventTimeLabel({ event, locale, now })}
				{durationLabel ? <>, {durationLabel}</> : null}
			</span>
		</>
	)

	return (
		<li className="relative pl-3.25" title={account?.accountLabel ?? undefined}>
			<span
				aria-hidden
				className={clsx(
					'absolute inset-y-0.75 left-0 w-0.75 rounded-full opacity-75',
					CALENDAR_ACCOUNT_CATEGORY_STYLES[category].dotClassName,
				)}
			/>
			{hasDetails ? (
				<button
					aria-controls={detailsId}
					aria-expanded={isExpanded}
					className="block w-full cursor-pointer rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
					onClick={() => setIsExpanded((isCurrentlyOpen) => !isCurrentlyOpen)}
					type="button"
				>
					{summary}
				</button>
			) : (
				summary
			)}
			<AnimatePresence initial={false}>
				{hasDetails && isExpanded ? (
					<motion.div
						animate={{ height: 'auto', opacity: 1 }}
						className="overflow-hidden"
						exit={{ height: 0, opacity: 0 }}
						id={detailsId}
						initial={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
					>
						<div className="space-y-1.5 pt-1.5 text-[13px] leading-4.5 wrap-break-word text-(--muted-text)">
							{event.location ? <p>{event.location}</p> : null}
							{event.description ? (
								<p className="whitespace-pre-wrap">{event.description}</p>
							) : null}
							{event.webLink ? (
								<a
									className="inline-block rounded-sm text-white underline decoration-white/40 underline-offset-3 hover:decoration-white focus-visible:outline-2 focus-visible:outline-blue-500"
									href={event.webLink}
									rel="noopener noreferrer"
									target="_blank"
								>
									<Trans>Open in calendar</Trans>
								</a>
							) : null}
						</div>
					</motion.div>
				) : null}
			</AnimatePresence>
		</li>
	)
}
