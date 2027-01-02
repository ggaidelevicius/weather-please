import type { ReactNode } from 'react'

import { motion } from 'framer-motion'

import type { CalendarAccountSummary } from '../hooks/use-calendar-connection'
import type { CalendarEvent } from '../model/calendar-event'

import { BlurredMargin } from '../../../shared/ui/blurred-margin'
import { ContainedScroller } from '../../../shared/ui/contained-scroller'
import { LAYOUT_FADE } from '../../../shared/ui/layout-fade'
import { CalendarAgenda } from './calendar-agenda'

// Runs down the right on wide screens and across the top on narrow ones. The
// wrapper must not create a stacking context: the margin goes behind the
// forecast while the events stay in front of it.
export const UpcomingEvents = ({
	accounts,
	events,
	isLoading,
	isVisible,
	locale,
	notice,
	now,
}: Readonly<{
	accounts: CalendarAccountSummary[]
	events: CalendarEvent[]
	isLoading?: boolean
	isVisible: boolean
	locale: string
	notice?: ReactNode
	now: number
}>) => (
	<div className="pointer-events-none absolute inset-x-0 top-0 lg:bottom-0 lg:left-auto lg:w-76">
		<BlurredMargin
			// Narrow screens can have tiles underneath, so it covers those.
			className="inset-x-0 top-0 -bottom-32 z-5 [--edge-direction:to_bottom] [--edge-size:12rem] [--edge-start:calc(100cqh-12rem)] [--trim-bottom:1] lg:bottom-0 lg:left-auto lg:z-1 lg:w-220 lg:[--edge-direction:to_left] lg:[--edge-size:600px] lg:[--edge-start:280px] lg:[--trim-bottom:0] lg:[--trim-left:1]"
			isVisible={isVisible}
		/>
		<motion.div
			animate={isVisible ? { opacity: 1, x: 0 } : { opacity: 0, x: 24 }}
			aria-hidden={!isVisible}
			className="relative z-10 flex max-h-[45vh] flex-col px-6 pt-6 text-sm leading-4.75 text-white/94 [--muted-text:rgb(255_255_255/0.84)] max-lg:in-[body:has([data-weather-alerts])]:pt-21 lg:h-full lg:max-h-none lg:pb-22"
			inert={!isVisible}
			initial={false}
			transition={{ duration: 0.25, ease: 'easeOut' }}
		>
			<motion.div {...LAYOUT_FADE} className="flex min-h-0 flex-col gap-6">
				{notice ? (
					<div className="pointer-events-auto lg:-ml-10">{notice}</div>
				) : null}
				<ContainedScroller>
					<CalendarAgenda
						accounts={accounts}
						events={events}
						isLoading={isLoading}
						locale={locale}
						now={now}
					/>
				</ContainedScroller>
			</motion.div>
		</motion.div>
	</div>
)
