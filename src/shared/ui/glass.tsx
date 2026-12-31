import type { MotionStyle, MotionValue } from 'framer-motion'
import type { ReactNode } from 'react'

import { motion } from 'framer-motion'
import { useRef } from 'react'

import type { Fade } from './layout-fade'

import { useGlassLook } from '../hooks/use-glass-look'
import {
	GLASS_EDGE_CLASS_NAME,
	GLASS_PRESENCE,
	GLASS_STYLE,
	GLASS_TINT,
} from './glass-surface'
import { EASE_OUT } from './panel-motion'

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
 */
export const Glass = ({
	children,
	className,
	fade,
}: Readonly<{
	children: ReactNode
	/** Positions, rounds, and lays out the panel. */
	className: string
	fade: Fade
}>) => {
	const ref = useRef<HTMLDivElement>(null)
	const { textOpacity, tint } = useGlassLook(ref)
	const style: MotionStyle &
		Record<'--muted-text', string> &
		Record<typeof GLASS_TINT | typeof TEXT_OPACITY, MotionValue<number>> = {
		'--muted-text': `rgb(255 255 255 / var(${TEXT_OPACITY}))`,
		[GLASS_TINT]: tint,
		[TEXT_OPACITY]: textOpacity,
	}

	return (
		<motion.div className={className} ref={ref} style={style}>
			<motion.div
				{...getBlurMotion(fade)}
				className="absolute inset-0 rounded-[inherit]"
				data-recedes-glass={fade['data-recedes']}
				style={GLASS_STYLE}
			/>
			<motion.div {...fade} className={GLASS_EDGE_CLASS_NAME} />
			{children}
		</motion.div>
	)
}

// The blur grows ahead of the fade, so that sharp detail is gone at once.
const getBlurMotion = ({ animate, exit, initial, transition }: Fade) => ({
	animate: { [GLASS_PRESENCE]: animate.opacity },
	exit: exit && { [GLASS_PRESENCE]: exit.opacity, transition: exit.transition },
	initial: { [GLASS_PRESENCE]: initial.opacity },
	transition: {
		duration: transition.duration,
		ease: animate.opacity === 1 ? EASE_OUT : ('easeInOut' as const),
	},
})
