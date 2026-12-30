import type { ReactNode } from 'react'

import { Dialog, DialogPanel } from '@headlessui/react'
import { Trans } from '@lingui/react/macro'
import { IconX } from '@tabler/icons-react'
import {
	animate,
	motion,
	useIsPresent,
	useMotionValue,
	useReducedMotion,
	useTransform,
} from 'framer-motion'
import { useEffect, useRef } from 'react'

import type { WarmUpPages } from './panel-warm-up'

import { pauseGlassLook } from '../hooks/use-glass-look'
import { Glass } from './glass'
import { getPanelMovement, PANEL_FADE } from './panel-motion'
import { PanelPages } from './panel-pages'
import { PanelWarmUp } from './panel-warm-up'

const RESIZE_MS = 450
const RESIZE = {
	bounce: 0,
	duration: RESIZE_MS / 1000,
	type: 'spring',
} as const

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
	warmUpPages,
}: Readonly<{
	children: ReactNode
	/** Steps back to the first page. Leave it out on the first page itself. */
	onBack?: () => void
	onClose: () => void
	/** Changing it slides from one page to another. */
	pageId: string
	title: ReactNode
	/** The slide that is hardest to draw, to prepare for while the panel rests. */
	warmUpPages?: WarmUpPages
}>) => {
	const height = useMotionValue(0)
	const snappedHeight = useTransform(height, snapToScreenPixels)
	const naturalHeightRef = useRef(0)
	const shouldReduceMotion = useReducedMotion()
	const isPresent = useIsPresent()

	const resize = (naturalHeight: number) => {
		const isFirst = naturalHeightRef.current === 0
		naturalHeightRef.current = naturalHeight
		const nextHeight = Math.min(naturalHeight, getMaximumHeight())
		if (isFirst || shouldReduceMotion) height.jump(nextHeight)
		else {
			pauseGlassLook(RESIZE_MS)
			void animate(height, nextHeight, RESIZE)
		}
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
					style={{ height: snappedHeight }}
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
								{warmUpPages ? <PanelWarmUp pages={warmUpPages} /> : null}
								<PanelPages
									onBack={onBack}
									onResize={resize}
									pageId={pageId}
									title={title}
								>
									{children}
								</PanelPages>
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

const getMaximumHeight = () =>
	window.matchMedia(FLOATING_QUERY).matches
		? window.innerHeight - 2 * FLOATING_INSET
		: window.innerHeight * SHEET_MAX_SHARE

/**
 * The panel hangs from its bottom edge, so a height between two pixels would put
 * its contents between them too, where rounded corners are much slower to draw.
 */
const snapToScreenPixels = (length: number) =>
	Math.round(length * window.devicePixelRatio) / window.devicePixelRatio
