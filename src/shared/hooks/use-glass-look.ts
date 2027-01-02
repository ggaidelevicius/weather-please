import type { MotionValue } from 'framer-motion'
import type { RefObject } from 'react'

import { animate, useMotionValue } from 'framer-motion'
import { useEffect } from 'react'

import type { GlassLook } from '../lib/glass-look'

import { getGlassLook } from '../lib/glass-look'

const CELL_SIZE = 12
// The dashboard's background, or one inside an element on the website.
const BACKGROUND_SELECTOR =
	'body > canvas, [data-glass-background] :is(canvas, img)'
const MEASURE_INTERVAL_MS = 200
// Readable over anything, for browsers that cannot read the background.
const FALLBACK_LOOK: GlassLook = { textOpacity: 0.8, tint: 0.66 }
const SMALLEST_CHANGE = 0.009
// Keeps text readable promptly, and clears without hurry.
const STRENGTHEN = { bounce: 0, duration: 0.6, type: 'spring' } as const
const RELAX = { bounce: 0, duration: 1.8, type: 'spring' } as const

let pausedUntil = 0

/**
 * Lets the glass keep its look for a while. Reading the background waits for the
 * graphics card, and when that is busy, everything else on the page waits too.
 */
export const pauseGlassLook = (durationMs: number): void => {
	pausedUntil = Math.max(pausedUntil, performance.now() + durationMs)
}

/**
 * Keeps glass and its small text in step with the moving background behind it.
 * Glass that already has a look eases into its first measured one.
 */
export const useGlassLook = (
	ref: RefObject<HTMLElement | null>,
	{ hasLook = false }: Readonly<{ hasLook?: boolean }> = {},
): Readonly<Record<keyof GlassLook, MotionValue<number>>> => {
	const textOpacity = useMotionValue(FALLBACK_LOOK.textOpacity)
	const tint = useMotionValue(FALLBACK_LOOK.tint)

	useEffect(() => {
		const canvas = document.createElement('canvas')
		// Keeps the shrinking on the graphics card, where the background is.
		const context = canvas.getContext('2d', { willReadFrequently: false })
		const element = ref.current
		if (!context || !element) return
		let goal: GlassLook | null = null

		const measure = () => {
			if (document.hidden) return
			if (goal && performance.now() < pausedUntil) return
			const nextGoal = measureLook({ context, element })
			if (!nextGoal) return
			const look =
				goal ??
				(hasLook ? { textOpacity: textOpacity.get(), tint: tint.get() } : null)
			if (!look) {
				textOpacity.jump(nextGoal.textOpacity)
				tint.jump(nextGoal.tint)
			} else {
				const change =
					nextGoal.tint - look.tint + nextGoal.textOpacity - look.textOpacity
				if (Math.abs(change) < SMALLEST_CHANGE) return
				const transition = change > 0 ? STRENGTHEN : RELAX
				void animate(textOpacity, nextGoal.textOpacity, transition)
				void animate(tint, nextGoal.tint, transition)
			}
			goal = nextGoal
		}
		measure()
		const intervalId = setInterval(measure, MEASURE_INTERVAL_MS)
		// A panel that is opening has no height at first. This measures it as soon as
		// it does, before it is painted, so it never shows the fallback.
		const resizeObserver = new ResizeObserver(() => {
			if (!goal) measure()
		})
		resizeObserver.observe(element)

		return () => {
			clearInterval(intervalId)
			resizeObserver.disconnect()
			textOpacity.stop()
			tint.stop()
		}
	}, [hasLook, ref, textOpacity, tint])

	return { textOpacity, tint }
}

const measureLook = ({
	context,
	element,
}: Readonly<{
	context: CanvasRenderingContext2D
	element: HTMLElement
}>): GlassLook | null => {
	const { height, left, top, width } = element.getBoundingClientRect()
	const columns = Math.round(width / CELL_SIZE)
	const rows = Math.round(height / CELL_SIZE)
	const isInView =
		left < window.innerWidth &&
		left + width > 0 &&
		top < window.innerHeight &&
		top + height > 0
	if (columns < 1 || rows < 1 || !isInView) return null

	const { canvas } = context
	if (canvas.width !== columns) canvas.width = columns
	if (canvas.height !== rows) canvas.height = rows
	context.fillStyle = getComputedStyle(document.documentElement).backgroundColor
	context.fillRect(0, 0, columns, rows)
	context.imageSmoothingQuality = 'medium'
	// A background that is still fading in counts in full, so the glass is ready
	// for it.
	for (const background of document.querySelectorAll<
		HTMLCanvasElement | HTMLImageElement
	>(BACKGROUND_SELECTOR)) {
		if (background instanceof HTMLImageElement && !background.naturalWidth)
			continue
		const area = background.getBoundingClientRect()
		context.drawImage(
			background,
			((area.left - left) / width) * columns,
			((area.top - top) / height) * rows,
			(area.width / width) * columns,
			(area.height / height) * rows,
		)
	}

	return getGlassLook({
		// Glass that is scaled down also blurs less.
		cellSize: CELL_SIZE * (element.offsetWidth / width),
		height: rows,
		pixels: context.getImageData(0, 0, columns, rows).data,
		width: columns,
	})
}
