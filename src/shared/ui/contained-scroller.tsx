import type { ReactNode } from 'react'

import { clsx } from 'clsx'
import { useRef } from 'react'

import { useContainedScroll } from '../hooks/use-contained-scroll'

// Scrolls without switching the weather view, and fades out while there is more
// below.
export const ContainedScroller = ({
	children,
	className,
	contentClassName,
}: Readonly<{
	children: ReactNode
	className?: string
	contentClassName?: string
}>) => {
	const contentRef = useRef<HTMLDivElement>(null)
	const scrollerRef = useRef<HTMLDivElement>(null)
	const { hasMoreBelow } = useContainedScroll({ contentRef, scrollerRef })

	return (
		<div
			className={clsx(
				// The negative margin gives focus rings room inside the clipped area.
				'pointer-events-auto -mx-1.5 min-h-0 scrollbar-none overflow-y-auto overscroll-contain px-1.5',
				hasMoreBelow &&
					'mask-[linear-gradient(to_bottom,black_calc(100%-3rem),transparent)]',
				className,
			)}
			ref={scrollerRef}
		>
			<div className={contentClassName} ref={contentRef}>
				{children}
			</div>
		</div>
	)
}
