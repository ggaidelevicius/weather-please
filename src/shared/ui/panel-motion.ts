export const EASE_OUT = [0.22, 1, 0.36, 1] as const

export const PANEL_FADE = {
	animate: { opacity: 1 },
	exit: { opacity: 0, transition: { duration: 0.16 } },
	initial: { opacity: 0 },
	transition: { duration: 0.25 },
} as const

// How the setup panel becomes the dashboard, in seconds. Its words clear first.
// Its glass then reshapes into the layout's, or melts if the layout has none, and
// the dashboard arrives once `SETUP_EXIT_DURATION` has passed.
const WORDS_EXIT_DURATION = 0.26
const GLASS_EXIT_DELAY = 0.18
export const SETUP_EXIT_DURATION = 0.64

export const SETUP_GLASS_FADE = {
	...PANEL_FADE,
	exit: {
		opacity: 0,
		transition: {
			delay: GLASS_EXIT_DELAY,
			duration: SETUP_EXIT_DURATION - GLASS_EXIT_DELAY,
		},
	},
} as const

export const SETUP_WORDS_FADE = {
	...PANEL_FADE,
	exit: {
		filter: ['blur(0px)', 'blur(6px)'],
		opacity: 0,
		transition: { duration: WORDS_EXIT_DURATION },
	},
}

export const GLASS_RESHAPE = {
	delay: GLASS_EXIT_DELAY * 1000,
	duration: 720,
	easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
	fill: 'backwards',
} as const satisfies KeyframeAnimationOptions

/** How a panel arrives and leaves. Its glass and contents fade on their own. */
export const getPanelMovement = ({
	shouldReduceMotion,
}: Readonly<{ shouldReduceMotion: boolean }>) =>
	({
		animate: { scale: 1, y: 0 },
		exit: { scale: 0.98, transition: { duration: 0.16 }, y: 6 },
		initial: shouldReduceMotion ? false : { scale: 0.96, y: 12 },
		transition: { duration: 0.4, ease: EASE_OUT },
	}) as const
