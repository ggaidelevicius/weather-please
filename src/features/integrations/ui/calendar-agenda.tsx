import type { ComponentProps } from 'react'

import { AnimatePresence, motion } from 'framer-motion'

import { getDateTime } from '../../../shared/lib/time'
import { LAYOUT_FADE } from '../../../shared/ui/layout-fade'
import { EventAgenda, getRelativeDayName } from './event-agenda'

// Holds the place of the first events until they arrive, then fades into them.
export const CalendarAgenda = ({
	isLoading = false,
	...props
}: Readonly<ComponentProps<typeof EventAgenda> & { isLoading?: boolean }>) => (
	<motion.div
		animate={{ opacity: 1 }}
		className="grid grid-cols-1 *:col-start-1 *:row-start-1"
		exit={{ opacity: 0 }}
		initial={false}
		transition={LAYOUT_FADE.transition}
	>
		<AnimatePresence initial={false}>
			<motion.div
				animate={{ opacity: 1 }}
				exit={{ opacity: 0 }}
				initial={{ opacity: 0 }}
				key={isLoading ? 'loading' : 'events'}
				transition={LAYOUT_FADE.transition}
			>
				{isLoading ? (
					<PendingEvents locale={props.locale} now={props.now} />
				) : (
					<EventAgenda {...props} />
				)}
			</motion.div>
		</AnimatePresence>
	</motion.div>
)

const PendingEvents = ({
	locale,
	now,
}: Readonly<{ locale: string; now: number }>) => {
	const today = getDateTime({ timestamp: now }).toPlainDate()

	return (
		<div aria-hidden data-testid="pending-events">
			<p className="mb-1.75 text-[13px] text-(--muted-text) first-letter:uppercase">
				{getRelativeDayName({ date: today, locale, today })}
			</p>
			<div className="grid animate-breathe gap-2.5 motion-reduce:animate-none">
				{[0, 1].map((index) => (
					<div className="relative pl-3.25" key={index}>
						<span className="absolute inset-y-0.75 left-0 w-0.75 rounded-full bg-white/50" />
						<p className="font-medium">–</p>
						<p className="text-[13px] leading-4.5 text-(--muted-text)">–</p>
					</div>
				))}
			</div>
		</div>
	)
}
