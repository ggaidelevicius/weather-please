import type { ReactNode } from 'react'

import { motion } from 'framer-motion'
import { startTransition, useEffect, useEffectEvent, useState } from 'react'
import { createPortal } from 'react-dom'

import { pauseGlassLook } from '../hooks/use-glass-look'
import { readLocalStorage, writeLocalStorage } from '../lib/local-storage'
import { getCurrentDate } from '../lib/time'
import { Glass } from './glass'
import { PANEL_FADE } from './panel-motion'
import { PanelPages } from './panel-pages'

// A panel has finished opening by then, so nothing is moving.
const PANEL_REST_MS = 420
// Leaves the dashboard time to load and settle.
const DASHBOARD_REST_MS = 3000
const LAST_WARM_UP_KEY = 'weather-please:last-panel-warm-up'
// A little longer than a slide takes, so that each page also comes to rest.
const SLIDE_MS = 700
const MAXIMUM_SLIDES = 8
// The first can run smoothly only because its pictures are still loading.
const SMOOTH_SLIDES_NEEDED = 2
// Longer than drawing takes, and shorter than preparing does.
const STOP_MS = 60

// Browsers skip anything that is fully clear.
const FAINT = 0.004
const FAINT_FADE = {
	animate: { opacity: FAINT },
	initial: { opacity: 0 },
	transition: { duration: 0 },
}

/** Any words to slide from, and then the page with the most to draw. */
export type WarmUpPages = readonly [ReactNode, ReactNode]

/**
 * Warms up where a panel would open, before anyone opens it.
 */
export const DailyPanelWarmUp = ({
	pages,
}: Readonly<{ pages: WarmUpPages }>) => {
	const [isDrawing, setIsDrawing] = useState(false)

	useEffect(() => {
		if (!isWarmUpDue()) return
		const timeoutId = setTimeout(() => setIsDrawing(true), DASHBOARD_REST_MS)
		return () => clearTimeout(timeoutId)
	}, [])

	if (!isDrawing) return null

	return createPortal(
		<div
			aria-hidden
			className="pointer-events-none fixed right-0 bottom-0 h-64 w-full sm:right-6 sm:bottom-6 sm:w-92"
			inert
		>
			<Glass
				className="absolute inset-0 rounded-t-[22px] sm:rounded-[22px]"
				fade={FAINT_FADE}
			>
				<motion.div
					{...PANEL_FADE}
					className="absolute inset-0 overflow-hidden rounded-[inherit]"
				>
					{/* A real panel has a page and a button around the one that slides, and
					corners that round several layers are drawn in another way. */}
					<div style={{ opacity: FAINT }}>{pages[0]}</div>
					<PanelWarmUp onDone={() => setIsDrawing(false)} pages={pages} />
					<div className="absolute top-3 right-3" style={{ opacity: FAINT }}>
						{pages[0]}
					</div>
				</motion.div>
			</Glass>
		</div>,
		document.body,
	)
}

/**
 * Plays the slide to a page, too faintly to see, while the panel rests. The first
 * time that a browser draws something in a new way, it can stop for a fifth of a
 * second to prepare the graphics card, and a slide needs that several times.
 * Browsers keep the result, but lose it after an update or a while without use, so
 * this runs once a day and per browser version.
 *
 * Repeats until a slide runs without a stop, because whatever a stop skips over
 * is not drawn, and so not prepared for either.
 */
export const PanelWarmUp = ({
	onDone,
	pages,
}: Readonly<{ onDone?: () => void; pages: WarmUpPages }>) => {
	const [slide, setSlide] = useState<null | number>(null)

	const handleDone = useEffectEvent(() => onDone?.())

	useEffect(() => {
		if (!isWarmUpDue()) return
		let slideCount = 0
		let smoothSlideCount = 0
		let longestGap = 0
		let lastFrameTime = 0
		let frameId = 0
		let timeoutId = 0

		const handleFrame = (time: number) => {
			if (lastFrameTime) longestGap = Math.max(longestGap, time - lastFrameTime)
			lastFrameTime = time
			frameId = requestAnimationFrame(handleFrame)
		}
		const step = () => {
			// Browsers draw nothing in a hidden tab.
			if (document.hidden) {
				lastFrameTime = 0
				timeoutId = window.setTimeout(step, SLIDE_MS)
				return
			}
			// The first step only shows the page to slide from.
			if (slideCount > 1)
				smoothSlideCount = longestGap < STOP_MS ? smoothSlideCount + 1 : 0
			if (
				smoothSlideCount >= SMOOTH_SLIDES_NEEDED ||
				slideCount > MAXIMUM_SLIDES
			) {
				writeLocalStorage({ key: LAST_WARM_UP_KEY, value: getWarmUpStamp() })
				cancelAnimationFrame(frameId)
				setSlide(null)
				handleDone()
				return
			}
			const nextSlide = slideCount
			startTransition(() => setSlide(nextSlide))
			pauseGlassLook(SLIDE_MS)
			slideCount += 1
			longestGap = 0
			timeoutId = window.setTimeout(step, SLIDE_MS)
		}
		timeoutId = window.setTimeout(() => {
			frameId = requestAnimationFrame(handleFrame)
			step()
		}, PANEL_REST_MS)

		return () => {
			cancelAnimationFrame(frameId)
			clearTimeout(timeoutId)
		}
	}, [])

	if (slide === null) return null

	return (
		<motion.div
			// Pictures that land between two pixels are drawn in another way, and so are
			// pages that fade while they rest, so this passes through both.
			animate={{ opacity: [1, 1, 1, 0.9], top: [20.3, 0, 0, 0] }}
			aria-hidden
			className="pointer-events-none absolute inset-0"
			inert
			transition={{
				duration: SLIDE_MS / 1000,
				ease: 'linear',
				repeat: Infinity,
				times: [0, 0.5, 0.8, 1],
			}}
		>
			<PanelPages direction={1} onResize={() => {}} pageId={String(slide)}>
				{/* Only the contents are faint. Pages that were faint themselves would be
				layered in another way, which needs other preparations. */}
				<div style={{ opacity: FAINT }}>{pages[slide % 2]}</div>
			</PanelPages>
		</motion.div>
	)
}

const isWarmUpDue = () =>
	readLocalStorage(LAST_WARM_UP_KEY) !== getWarmUpStamp()

const getWarmUpStamp = () => `${getCurrentDate()} ${navigator.userAgent}`
