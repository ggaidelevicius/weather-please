import type { FocusEvent, ReactNode } from 'react'

import { clsx } from 'clsx'
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { getTooltipPosition } from '../lib/tooltip-position'

/**
 * Shows a short label over its children on hover or keyboard focus. The label
 * lives at the end of the page, so scrolling areas and panels never cut it off.
 * It is hidden from screen readers: the children need their own label.
 */
export const Tooltip = ({
	children,
	className,
	label,
}: Readonly<{ children: ReactNode; className?: string; label: ReactNode }>) => {
	const anchorRef = useRef<HTMLDivElement>(null)
	const tooltipRef = useRef<HTMLSpanElement>(null)
	const [isShown, setIsShown] = useState(false)
	// It stays on the page after its first appearance, so it can fade out.
	const [hasBeenShown, setHasBeenShown] = useState(false)

	const handleShow = () => {
		setHasBeenShown(true)
		setIsShown(true)
	}
	const handleHide = () => setIsShown(false)
	const handleFocus = (event: FocusEvent) => {
		if (event.target.matches(':focus-visible')) handleShow()
	}

	useLayoutEffect(() => {
		const tooltip = tooltipRef.current
		if (!isShown || !tooltip || !anchorRef.current) return
		const { left, top } = getTooltipPosition({
			anchor: anchorRef.current.getBoundingClientRect(),
			tooltip: { height: tooltip.offsetHeight, width: tooltip.offsetWidth },
			viewport: {
				height: window.innerHeight,
				width: document.documentElement.clientWidth,
			},
		})
		tooltip.style.left = `${left}px`
		tooltip.style.top = `${top}px`
	}, [isShown, label])

	return (
		<div
			className={className}
			onBlur={handleHide}
			onFocus={handleFocus}
			onPointerDown={handleHide}
			onPointerEnter={handleShow}
			onPointerLeave={handleHide}
			ref={anchorRef}
		>
			{children}
			{hasBeenShown
				? createPortal(
						<span
							aria-hidden="true"
							className={clsx(
								'pointer-events-none fixed top-0 left-0 z-100 w-max max-w-[calc(100vw-1rem)] truncate rounded-full border border-white/10 bg-dark-900/95 px-2 py-1 text-xs text-dark-100 shadow-md transition-opacity duration-200 starting:opacity-0',
								isShown ? 'opacity-100' : 'opacity-0',
							)}
							ref={tooltipRef}
						>
							{label}
						</span>,
						document.body,
					)
				: null}
		</div>
	)
}
