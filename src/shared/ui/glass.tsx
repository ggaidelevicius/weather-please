import type { MotionStyle, MotionValue } from 'framer-motion'
import type { ReactNode } from 'react'

import { motion } from 'framer-motion'
import { useRef } from 'react'

import type { Fade } from './layout-fade'

import { useGlassLook } from '../hooks/use-glass-look'
import {
	GLASS_BLUR,
	GLASS_SATURATION,
	GLASS_TINT_COLOR,
} from '../lib/glass-look'
import { getNoiseImage } from './noise-image'
import { EASE_OUT } from './panel-motion'

const PRESENCE = '--glass-presence'
const TEXT_OPACITY = '--glass-text-opacity'
const TINT = '--glass-tint'

const BACKDROP_FILTER = `blur(calc(${GLASS_BLUR}px * var(${PRESENCE}, 1))) saturate(calc(1 + ${(GLASS_SATURATION - 1).toFixed(2)} * var(${PRESENCE}, 1)))`

const GLASS_STYLE = {
	backdropFilter: BACKDROP_FILTER,
	backgroundColor: `rgb(${GLASS_TINT_COLOR.join(' ')} / calc(var(${TINT}) * var(${PRESENCE}, 1)))`,
	// Too faint to see, and just strong enough to hide steps between the colours
	// of the blurred background.
	backgroundImage: getNoiseImage([
		{
			colors: '0 0 0 0 0.118 0 0 0 0 0.122 0 0 0 0 0.141 0 0.12 0 0 -0.04',
			seed: 1,
		},
	]),
	WebkitBackdropFilter: BACKDROP_FILTER,
}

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
		Record<typeof TEXT_OPACITY | typeof TINT, MotionValue<number>> = {
		'--muted-text': `rgb(255 255 255 / var(${TEXT_OPACITY}))`,
		[TEXT_OPACITY]: textOpacity,
		[TINT]: tint,
	}

	return (
		<motion.div className={className} ref={ref} style={style}>
			<motion.div
				{...getBlurMotion(fade)}
				className="absolute inset-0 rounded-[inherit]"
				data-recedes-glass={fade['data-recedes']}
				style={GLASS_STYLE}
			/>
			<motion.div
				{...fade}
				className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1),inset_0_1px_0_0_rgb(255_255_255/0.24),0_12px_40px_rgb(0_0_0/0.24)]"
			/>
			{children}
		</motion.div>
	)
}

// The blur grows ahead of the fade, so that sharp detail is gone at once.
const getBlurMotion = ({ animate, exit, initial, transition }: Fade) => ({
	animate: { [PRESENCE]: animate.opacity },
	exit: exit && { [PRESENCE]: exit.opacity, transition: exit.transition },
	initial: { [PRESENCE]: initial.opacity },
	transition: {
		duration: transition.duration,
		ease: animate.opacity === 1 ? EASE_OUT : ('easeInOut' as const),
	},
})
