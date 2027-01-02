export type Fade = Readonly<{
	animate: {
		filter?: string
		opacity: number
		transitionEnd?: { filter: string }
	}
	'data-recedes'?: string
	exit?: { opacity: number; transition: { delay?: number; duration: number } }
	initial: { filter?: string; opacity: number }
	transition: { delay?: number; duration: number; ease?: 'easeOut' }
}>

// The forecast, the calendar, and the shading behind them fade in together, so
// they all share this one timing.
export const LAYOUT_FADE = {
	animate: { opacity: 1 },
	'data-recedes': '',
	initial: { opacity: 0 },
	transition: { duration: 0.5, ease: 'easeOut' },
} as const satisfies Fade

/** Leaves for another view, and comes back, quicker than the first time. */
export const VIEW_TRANSITION = { duration: 0.25, ease: 'easeOut' } as const
