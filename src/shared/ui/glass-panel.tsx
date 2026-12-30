import type { ReactNode } from 'react'

import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { Trans } from '@lingui/react/macro'
import { IconChevronLeft, IconX } from '@tabler/icons-react'
import {
	animate,
	AnimatePresence,
	motion,
	useIsPresent,
	useMotionValue,
	useReducedMotion,
} from 'framer-motion'
import { useEffect, useLayoutEffect, useRef } from 'react'

import { focusWithoutScrolling } from '../lib/focus-without-scrolling'
import { ContainedScroller } from './contained-scroller'
import { Glass } from './glass'
import { EASE_OUT, getPanelMovement, PANEL_FADE } from './panel-motion'

const RESIZE = { bounce: 0, duration: 0.45, type: 'spring' } as const

// Tailwind's `sm`, from where the panel floats instead of sitting on the bottom
// edge, and the 24 px that everything in a corner keeps from the edges.
const FLOATING_QUERY = '(min-width: 40rem)'
const FLOATING_INSET = 24
const SHEET_MAX_SHARE = 0.72

/**
 * Floats in the corner of the dashboard without covering or dimming it, so that
 * every change can be seen as it is made. Its height follows its contents.
 */
export const GlassPanel = ({
	children,
	onBack,
	onClose,
	pageId,
	title,
}: Readonly<{
	children: ReactNode
	/** Steps back to the first page. Leave it out on the first page itself. */
	onBack?: () => void
	onClose: () => void
	/** Changing it slides from one page to another. */
	pageId: string
	title: ReactNode
}>) => {
	const height = useMotionValue(0)
	const naturalHeightRef = useRef(0)
	const shouldReduceMotion = useReducedMotion()
	const direction = onBack ? 1 : -1
	const isPresent = useIsPresent()

	const resize = (naturalHeight: number) => {
		const isFirst = naturalHeightRef.current === 0
		naturalHeightRef.current = naturalHeight
		const nextHeight = Math.min(naturalHeight, getMaximumHeight())
		if (isFirst || shouldReduceMotion) height.jump(nextHeight)
		else void animate(height, nextHeight, RESIZE)
	}

	useEffect(() => {
		const handleResize = () => {
			height.jump(Math.min(naturalHeightRef.current, getMaximumHeight()))
		}
		window.addEventListener('resize', handleResize)
		return () => window.removeEventListener('resize', handleResize)
	}, [height])

	return (
		<Dialog
			className="relative z-50"
			// Hides the settings button, whose corner would show past the panel's.
			data-glass-dialog={isPresent ? '' : undefined}
			onClose={onClose}
			open
			static
		>
			<div className="pointer-events-none fixed inset-0 flex items-end justify-end sm:p-6">
				<motion.div
					{...getPanelMovement({
						shouldReduceMotion: Boolean(shouldReduceMotion),
					})}
					className="pointer-events-auto relative w-full origin-bottom-right sm:w-92"
					style={{ height }}
				>
					<DialogPanel className="absolute inset-0">
						<Glass
							className="absolute inset-0 rounded-t-[22px] sm:rounded-[22px]"
							fade={PANEL_FADE}
						>
							<motion.div
								{...PANEL_FADE}
								className="absolute inset-0 overflow-hidden rounded-[inherit]"
							>
								<AnimatePresence custom={direction} initial={false}>
									<motion.div
										animate="shown"
										className="absolute inset-0"
										custom={direction}
										exit="left"
										initial="entering"
										key={pageId}
										variants={shouldReduceMotion ? FADING_PAGE : SLIDING_PAGE}
									>
										<PanelPage onBack={onBack} onResize={resize} title={title}>
											{children}
										</PanelPage>
									</motion.div>
								</AnimatePresence>
								<button
									className="absolute top-3 right-3 grid size-9 cursor-pointer place-items-center rounded-full text-(--muted-text) transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
									onClick={onClose}
									type="button"
								>
									<IconX aria-hidden size={18} />
									<span className="sr-only">
										<Trans>Close</Trans>
									</span>
								</button>
							</motion.div>
						</Glass>
					</DialogPanel>
				</motion.div>
			</div>
		</Dialog>
	)
}

const PanelPage = ({
	children,
	onBack,
	onResize,
	title,
}: Readonly<{
	children: ReactNode
	onBack?: () => void
	onResize: (naturalHeight: number) => void
	title: ReactNode
}>) => {
	const contentRef = useRef<HTMLDivElement>(null)
	const headerRef = useRef<HTMLElement>(null)
	const isPresent = useIsPresent()
	const onResizeRef = useRef(onResize)

	useLayoutEffect(() => {
		onResizeRef.current = onResize
	}, [onResize])

	useLayoutEffect(() => {
		const content = contentRef.current
		const header = headerRef.current
		if (!content || !header || !isPresent) return
		let height = 0
		const measure = () => {
			const nextHeight = header.offsetHeight + content.offsetHeight
			if (nextHeight === height) return
			height = nextHeight
			onResizeRef.current(nextHeight)
		}
		measure()
		const resizeObserver = new ResizeObserver(measure)
		resizeObserver.observe(content)
		resizeObserver.observe(header)
		return () => resizeObserver.disconnect()
	}, [isPresent])

	return (
		<div className="flex h-full flex-col" inert={!isPresent}>
			<header
				className="flex shrink-0 items-center gap-1 pt-3 pr-14 pb-2 pl-5"
				ref={headerRef}
			>
				{onBack ? (
					<button
						className="-ml-2.5 grid size-9 cursor-pointer place-items-center rounded-full text-(--muted-text) transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
						onClick={onBack}
						ref={focusWithoutScrolling}
						type="button"
					>
						<IconChevronLeft aria-hidden size={20} />
						<span className="sr-only">
							<Trans>Back</Trans>
						</span>
					</button>
				) : null}
				<DialogTitle
					as="h2"
					className="flex min-h-9 items-center text-base font-semibold tracking-[-0.01em] text-white"
				>
					{title}
				</DialogTitle>
			</header>
			<ContainedScroller className="flex-1">
				<div className="px-5 pt-1 pb-5" ref={contentRef}>
					{children}
				</div>
			</ContainedScroller>
		</div>
	)
}

const FADING_PAGE = {
	entering: { opacity: 0 },
	left: { opacity: 0 },
	shown: { opacity: 1 },
}

// Pages come in from the right on the way in, and from the left on the way back.
const SLIDING_PAGE = {
	entering: (direction: number) => ({ opacity: 0, x: 28 * direction }),
	left: (direction: number) => ({
		opacity: 0,
		transition: { duration: 0.12 },
		x: -28 * direction,
	}),
	// Waits for the last page to clear, so that their words never overlap.
	shown: {
		opacity: 1,
		transition: { delay: 0.08, duration: 0.35, ease: EASE_OUT },
		x: 0,
	},
}

const getMaximumHeight = () =>
	window.matchMedia(FLOATING_QUERY).matches
		? window.innerHeight - 2 * FLOATING_INSET
		: window.innerHeight * SHEET_MAX_SHARE
