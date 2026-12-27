// The forecast, the calendar, and the shading behind them fade in together, so
// they all share this one timing.
export const LAYOUT_FADE = {
	animate: { opacity: 1 },
	initial: { opacity: 0 },
	transition: { duration: 0.5, ease: 'easeOut' },
} as const
