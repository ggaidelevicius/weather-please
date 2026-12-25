type Box = Readonly<{
	bottom: number
	left: number
	right: number
	top: number
}>

type Size = Readonly<{ height: number; width: number }>

const GAP = 8
const SCREEN_MARGIN = 8

/**
 * Centres a tooltip above its anchor, then moves it just far enough to stay on
 * screen. It goes below when there is no room above.
 */
export const getTooltipPosition = ({
	anchor,
	tooltip,
	viewport,
}: Readonly<{ anchor: Box; tooltip: Size; viewport: Size }>): {
	left: number
	top: number
} => {
	const centered = (anchor.left + anchor.right - tooltip.width) / 2
	const furthestRight = viewport.width - tooltip.width - SCREEN_MARGIN
	const above = anchor.top - GAP - tooltip.height

	return {
		left: Math.max(SCREEN_MARGIN, Math.min(centered, furthestRight)),
		top: above >= SCREEN_MARGIN ? above : anchor.bottom + GAP,
	}
}
