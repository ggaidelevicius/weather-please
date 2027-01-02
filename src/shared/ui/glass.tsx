import type { MotionStyle, MotionValue } from 'framer-motion'
import type { ReactNode, RefObject } from 'react'

import { clsx } from 'clsx'
import { motion } from 'framer-motion'
import { useLayoutEffect, useRef } from 'react'

import type { Fade } from './layout-fade'

import { useGlassLook } from '../hooks/use-glass-look'
import {
	GLASS_EDGE_CLASS_NAME,
	GLASS_PRESENCE,
	GLASS_STYLE,
	GLASS_TINT,
} from './glass-surface'
import { EASE_OUT, GLASS_RESHAPE } from './panel-motion'

const TEXT_OPACITY = '--glass-text-opacity'

/**
 * A glass panel for the clock, the dock, and settings. It is as clear as the
 * background behind it allows, and a line of light keeps its edge visible when it
 * is clearest. Small text on it uses `--muted-text`, which brightens when the
 * background needs it to.
 *
 * An opacity fade would show the sharp background through the glass, and on a
 * parent it would stop the blur altogether. So the blur grows and shrinks instead,
 * and only the edge takes the fade. Contents need their own.
 *
 * With an `originRef`, this takes over from the glass there instead of fading in. It
 * starts with the same shape and look, and reshapes into its own.
 */
export const Glass = ({
	children,
	className,
	fade,
	originRef,
	ref,
}: Readonly<{
	children: ReactNode
	/** Positions, rounds, and lays out the panel. */
	className: string
	fade: Fade
	originRef?: RefObject<HTMLDivElement | null>
	ref?: RefObject<HTMLDivElement | null>
}>) => {
	const ownRef = useRef<HTMLDivElement>(null)
	const panelRef = ref ?? ownRef
	const shapeRef = useRef<HTMLDivElement>(null)
	const hasOrigin = originRef !== undefined
	const { textOpacity, tint } = useGlassLook(panelRef, { hasLook: hasOrigin })
	const style: MotionStyle &
		Record<'--muted-text', string> &
		Record<typeof GLASS_TINT | typeof TEXT_OPACITY, MotionValue<number>> = {
		'--muted-text': `rgb(255 255 255 / var(${TEXT_OPACITY}))`,
		[GLASS_TINT]: tint,
		[TEXT_OPACITY]: textOpacity,
	}

	useLayoutEffect(() => {
		const origin = originRef?.current
		const panel = panelRef.current
		const shape = shapeRef.current
		if (!origin || !panel || !shape) return

		tint.jump(Number(getComputedStyle(origin).getPropertyValue(GLASS_TINT)))
		const reshaping = takeOverGlass({ origin, panel, shape })
		return () => reshaping.cancel()
	}, [originRef, panelRef, tint])

	return (
		<motion.div
			className={clsx('group/glass', className)}
			ref={panelRef}
			style={style}
		>
			<div
				className="absolute inset-0 rounded-[inherit] group-data-glass-taken/glass:invisible"
				ref={shapeRef}
			>
				<motion.div
					{...getBlurMotion(fade)}
					className="absolute inset-0 rounded-[inherit]"
					data-recedes-glass={fade['data-recedes']}
					initial={
						hasOrigin ? false : { [GLASS_PRESENCE]: fade.initial.opacity }
					}
					style={GLASS_STYLE}
				/>
				<motion.div
					{...fade}
					animate={{ opacity: fade.animate.opacity }}
					className={GLASS_EDGE_CLASS_NAME}
					initial={hasOrigin ? false : { opacity: fade.initial.opacity }}
				/>
			</div>
			{children}
		</motion.div>
	)
}

const takeOverGlass = ({
	origin,
	panel,
	shape,
}: Readonly<Record<'origin' | 'panel' | 'shape', HTMLElement>>): Animation => {
	const originStyle = getComputedStyle(origin)
	// A motion value would only show from the next frame.
	panel.style.setProperty(GLASS_TINT, originStyle.getPropertyValue(GLASS_TINT))
	origin.dataset.glassTaken = ''
	return shape.animate(
		{
			borderRadius: [
				originStyle.borderRadius,
				getComputedStyle(panel).borderRadius,
			],
			inset: [getInset({ inner: origin, outer: panel }), '0px'],
		},
		GLASS_RESHAPE,
	)
}

const getInset = ({
	inner,
	outer,
}: Readonly<{ inner: HTMLElement; outer: HTMLElement }>): string => {
	const from = inner.getBoundingClientRect()
	const to = outer.getBoundingClientRect()
	return [
		from.top - to.top,
		to.right - from.right,
		to.bottom - from.bottom,
		from.left - to.left,
	]
		.map((side) => `${side}px`)
		.join(' ')
}

// The blur grows ahead of the fade, so that sharp detail is gone at once.
const getBlurMotion = ({ animate, exit, transition }: Fade) => ({
	animate: { [GLASS_PRESENCE]: animate.opacity },
	exit: exit && { [GLASS_PRESENCE]: exit.opacity, transition: exit.transition },
	transition: {
		duration: transition.duration,
		ease: animate.opacity === 1 ? EASE_OUT : ('easeInOut' as const),
	},
})
