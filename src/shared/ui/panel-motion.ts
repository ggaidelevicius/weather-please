export const EASE_OUT = [0.22, 1, 0.36, 1] as const

export const PANEL_FADE = {
	animate: { opacity: 1 },
	exit: { opacity: 0, transition: { duration: 0.16 } },
	initial: { opacity: 0 },
	transition: { duration: 0.25 },
} as const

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
