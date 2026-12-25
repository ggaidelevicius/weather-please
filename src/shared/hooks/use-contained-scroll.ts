import type { RefObject } from 'react'

import { useEffect, useState } from 'react'

const SCROLL_EVENT_NAMES = ['wheel', 'touchstart', 'touchend'] as const

// Wheel and touch gestures on the dashboard switch between weather views. A
// list only claims them while it has something to scroll.
export const useContainedScroll = ({
	contentRef,
	scrollerRef,
}: Readonly<{
	contentRef: RefObject<HTMLElement | null>
	scrollerRef: RefObject<HTMLElement | null>
}>): { hasMoreBelow: boolean } => {
	const [hasMoreBelow, setHasMoreBelow] = useState(false)

	useEffect(() => {
		const scroller = scrollerRef.current
		const content = contentRef.current
		if (!scroller || !content) return

		const handleGesture = (event: Event) => {
			if (scroller.scrollHeight > scroller.clientHeight + 1) {
				event.stopPropagation()
			}
		}
		const updateOverflow = () => {
			setHasMoreBelow(
				scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1,
			)
		}
		for (const eventName of SCROLL_EVENT_NAMES) {
			scroller.addEventListener(eventName, handleGesture, { passive: true })
		}
		scroller.addEventListener('scroll', updateOverflow, { passive: true })
		const resizeObserver = new ResizeObserver(updateOverflow)
		resizeObserver.observe(scroller)
		resizeObserver.observe(content)

		return () => {
			for (const eventName of SCROLL_EVENT_NAMES) {
				scroller.removeEventListener(eventName, handleGesture)
			}
			scroller.removeEventListener('scroll', updateOverflow)
			resizeObserver.disconnect()
		}
	}, [contentRef, scrollerRef])

	return { hasMoreBelow }
}
