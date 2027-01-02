import type { ReactNode } from 'react'

import { clsx } from 'clsx'
import { motion } from 'framer-motion'
import { useState } from 'react'

import { LAYOUT_FADE } from '../../../shared/ui/layout-fade'

// Shows the placeholder while its children are null. They only fade in after a
// wait, because the layout around them already fades in by itself.
export const Awaited = ({
	children,
	className,
	placeholder,
}: Readonly<{
	children: ReactNode
	className?: string
	placeholder?: ReactNode
}>) => {
	const isWaiting = children === null
	const [hasWaited] = useState(isWaiting)

	return (
		<motion.div
			animate={{ opacity: 1 }}
			className={className}
			initial={hasWaited && !isWaiting ? { opacity: 0 } : false}
			key={isWaiting ? 'waiting' : 'ready'}
			transition={LAYOUT_FADE.transition}
		>
			{isWaiting ? placeholder : children}
		</motion.div>
	)
}

// Takes up the room of a typical value, so nothing moves when the real one
// arrives.
export const PendingValue = ({
	className = 'justify-items-center',
	typicalValue = '00°',
}: Readonly<{ className?: string; typicalValue?: ReactNode }>) => (
	<span
		aria-hidden
		className={clsx('grid *:col-start-1 *:row-start-1', className)}
	>
		<span className="invisible">{typicalValue}</span>
		<span className="animate-breathe motion-reduce:animate-none">–</span>
	</span>
)
