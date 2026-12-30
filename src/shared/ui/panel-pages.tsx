import type { ReactNode } from 'react'

import { DialogTitle } from '@headlessui/react'
import { Trans } from '@lingui/react/macro'
import { IconChevronLeft } from '@tabler/icons-react'
import {
	AnimatePresence,
	motion,
	useIsPresent,
	useReducedMotion,
} from 'framer-motion'
import { useLayoutEffect, useRef } from 'react'

import { focusWithoutScrolling } from '../lib/focus-without-scrolling'
import { ContainedScroller } from './contained-scroller'
import { EASE_OUT } from './panel-motion'

/** Slides from one page of a panel to another whenever the page changes. */
export const PanelPages = ({
	children,
	direction,
	onBack,
	onResize,
	pageId,
	title,
}: Readonly<{
	children: ReactNode
	/** Which way to slide, if not simply forward when there is a way back. */
	direction?: -1 | 1
	onBack?: () => void
	onResize: (naturalHeight: number) => void
	pageId: string
	/** Names the dialog too, so leave it out of anything that is only for show. */
	title?: ReactNode
}>) => {
	const shouldReduceMotion = useReducedMotion()
	const custom = direction ?? (onBack ? 1 : -1)

	return (
		<AnimatePresence custom={custom} initial={false}>
			<motion.div
				animate="shown"
				className="absolute inset-0"
				custom={custom}
				exit="left"
				initial="entering"
				key={pageId}
				variants={shouldReduceMotion ? FADING_PAGE : SLIDING_PAGE}
			>
				<PanelPage onBack={onBack} onResize={onResize} title={title}>
					{children}
				</PanelPage>
			</motion.div>
		</AnimatePresence>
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
	title?: ReactNode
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
				{title ? (
					<DialogTitle
						as="h2"
						className="flex min-h-9 items-center text-base font-semibold tracking-[-0.01em] text-white"
					>
						{title}
					</DialogTitle>
				) : (
					<div className="min-h-9" />
				)}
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
