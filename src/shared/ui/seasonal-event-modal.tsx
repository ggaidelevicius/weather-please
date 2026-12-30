import type { KeyboardEvent, ReactNode, Ref, TouchEvent } from 'react'

import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { useLingui } from '@lingui/react'
import { Trans } from '@lingui/react/macro'
import { IconChevronLeft, IconChevronRight, IconX } from '@tabler/icons-react'
import { clsx } from 'clsx'
import { AnimatePresence, motion, useIsPresent } from 'framer-motion'
import { useRef, useState } from 'react'

import { getNoiseImage } from './noise-image'

type SeasonalEventModalProps = {
	/** Stays in view beneath every thought. */
	children?: ReactNode
	footerActions?: ReactNode
	isOpen: boolean
	onClose: () => void
	/** Shown one at a time. */
	thoughts: readonly ReactNode[]
	title: ReactNode
}

/**
 * Tells an event's story one thought at a time over the event's own background.
 * The dashboard fades away while it is open: `tailwind.css` hides everything that
 * has `data-recedes`.
 */
export const SeasonalEventModal = ({
	isOpen,
	...props
}: Readonly<SeasonalEventModalProps>) => (
	<AnimatePresence>
		{isOpen ? <SeasonalEventView {...props} /> : null}
	</AnimatePresence>
)

const SeasonalEventView = ({
	children,
	footerActions,
	onClose,
	thoughts,
	title,
}: Readonly<Omit<SeasonalEventModalProps, 'isOpen'>>) => {
	const [activeIndex, setActiveIndex] = useState(0)
	const { i18n } = useLingui()
	const isPresent = useIsPresent()
	const nextRef = useRef<HTMLButtonElement>(null)
	const swipeStartRef = useRef<null | number>(null)

	const step = (offset: number) =>
		setActiveIndex(
			(index) => (index + offset + thoughts.length) % thoughts.length,
		)

	const handleKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'ArrowLeft') step(-1)
		if (event.key === 'ArrowRight') step(1)
	}

	// React passes touches on to the dashboard, which would change its view.
	const handleTouchStart = (event: TouchEvent) => {
		event.stopPropagation()
		swipeStartRef.current = event.touches[0]?.clientX ?? null
	}
	const handleTouchEnd = (event: TouchEvent) => {
		event.stopPropagation()
		const end = event.changedTouches[0]?.clientX
		if (swipeStartRef.current === null || end === undefined) return
		const distance = end - swipeStartRef.current
		swipeStartRef.current = null
		if (Math.abs(distance) >= SWIPE_DISTANCE) step(distance < 0 ? 1 : -1)
	}

	return (
		<Dialog
			className="relative z-50 [--muted-text:rgb(255_255_255/0.8)]"
			data-event-view={isPresent ? 'open' : 'closing'}
			initialFocus={nextRef}
			onClose={onClose}
			onTouchEnd={handleTouchEnd}
			onTouchStart={handleTouchStart}
			open
			static
		>
			<motion.div
				{...SHADE_FADE}
				aria-hidden
				className="fixed inset-0"
				style={SHADE_STYLE}
			/>
			<motion.div {...WORDS_FADE} className="fixed inset-0 overflow-y-auto">
				<div className="flex min-h-full items-center justify-center px-6 py-16">
					<DialogPanel
						className="w-full max-w-155 text-center text-white"
						onKeyDown={handleKeyDown}
					>
						<DialogTitle
							as="h2"
							className="text-sm font-medium text-(--muted-text)"
						>
							{title}
						</DialogTitle>
						{/* The thoughts share one cell, which is as tall as the longest, so
						the controls never move. */}
						<div
							aria-live="polite"
							className="mt-5 mb-6 grid min-h-24 items-center text-[19px]/[1.5] font-medium tracking-[-0.012em] text-balance [word-break:auto-phrase] sm:text-[22px]/[1.5] [&:lang(ko)]:break-keep"
							// Lets Japanese and Korean break between phrases.
							lang={i18n.locale}
						>
							{thoughts.map((thought, index) => (
								<div
									aria-hidden={index !== activeIndex}
									className={clsx(
										'col-start-1 row-start-1',
										index === activeIndex
											? 'transition-opacity delay-200 duration-450'
											: 'invisible opacity-0 transition-[opacity,visibility] duration-300',
									)}
									key={index}
								>
									{thought}
								</div>
							))}
						</div>
						<div className="flex items-center justify-center">
							<StepButton onClick={() => step(-1)}>
								<IconChevronLeft aria-hidden size={18} stroke={1.75} />
								<span className="sr-only">
									<Trans>Previous</Trans>
								</span>
							</StepButton>
							{thoughts.map((_, index) => (
								<ThoughtLine
									count={thoughts.length}
									isActive={index === activeIndex}
									key={index}
									number={index + 1}
									onSelect={() => setActiveIndex(index)}
								/>
							))}
							<StepButton onClick={() => step(1)} ref={nextRef}>
								<IconChevronRight aria-hidden size={18} stroke={1.75} />
								<span className="sr-only">
									<Trans>Next</Trans>
								</span>
							</StepButton>
						</div>
						{children ? <div className="mt-7">{children}</div> : null}
						{footerActions ? (
							<div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
								{footerActions}
							</div>
						) : null}
						<button
							className="fixed top-4 right-4 grid size-10 cursor-pointer place-items-center rounded-full text-(--muted-text) transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
							onClick={onClose}
							type="button"
						>
							<IconX aria-hidden size={18} />
							<span className="sr-only">
								<Trans>Close</Trans>
							</span>
						</button>
					</DialogPanel>
				</div>
			</motion.div>
		</Dialog>
	)
}

const StepButton = ({
	children,
	onClick,
	ref,
}: Readonly<{
	children: ReactNode
	onClick: () => void
	ref?: Ref<HTMLButtonElement>
}>) => (
	<button
		className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-(--muted-text) transition-colors hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
		onClick={onClick}
		ref={ref}
		type="button"
	>
		{children}
	</button>
)

const ThoughtLine = ({
	count,
	isActive,
	number,
	onSelect,
}: Readonly<{
	count: number
	isActive: boolean
	number: number
	onSelect: () => void
}>) => (
	<button
		aria-current={isActive ? 'true' : undefined}
		className="group flex h-8 max-w-8 min-w-0 flex-1 cursor-pointer items-center rounded-sm px-0.75 focus-visible:outline-2 focus-visible:outline-white"
		onClick={onSelect}
		type="button"
	>
		<span
			aria-hidden
			className={clsx(
				'h-0.5 w-full rounded-full transition-colors duration-300',
				isActive ? 'bg-white' : 'bg-white/30 group-hover:bg-white/55',
			)}
		/>
		<span className="sr-only">
			<Trans>
				{number} of {count}
			</Trans>
		</span>
	</button>
)

const SWIPE_DISTANCE = 48

// The view stays mounted until the shade has gone, which takes as long as the
// dashboard's return in `tailwind.css`.
const SHADE_FADE = {
	animate: { opacity: 1 },
	exit: { opacity: 0, transition: { duration: 0.45, ease: 'easeOut' } },
	initial: { opacity: 0 },
	transition: { duration: 0.6, ease: 'easeOut' },
} as const

// Waits for the dashboard to clear, so that their words never overlap.
const WORDS_FADE = {
	animate: { opacity: 1 },
	exit: { opacity: 0, transition: { duration: 0.18, ease: 'easeOut' } },
	initial: { opacity: 0 },
	transition: { delay: 0.18, duration: 0.45, ease: 'easeOut' },
} as const

const SHADE_STRENGTH = 0.6
const SHADE_MINIMUM = 0.06

// Darkest behind the words, and eased so that it has no visible edge. The noise
// hides steps between its colours.
const SHADE_STYLE = {
	backgroundImage: [
		getNoiseImage([
			{
				colors: '0 0 0 0 0.027 0 0 0 0 0.031 0 0 0 0 0.043 0 0.16 0 0 -0.05',
				seed: 1,
			},
		]),
		`radial-gradient(ellipse max(68vw, 36rem) max(78vh, 36rem) at 50% 50%, ${Array.from(
			{ length: 9 },
			(_, index) => {
				const progress = index / 8
				const eased = progress ** 3 * (progress * (progress * 6 - 15) + 10)
				const alpha = SHADE_STRENGTH + (SHADE_MINIMUM - SHADE_STRENGTH) * eased

				return `rgb(7 8 11 / ${alpha.toFixed(3)}) ${(12 + progress * 88).toFixed(1)}%`
			},
		).join(', ')})`,
	].join(', '),
}
