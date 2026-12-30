import { getCurrentTimestamp } from './time'

const MINUTE_MS = 60_000
// Timers stand still while a computer sleeps, and waking it sends no event, so
// one long wait would run late by as long as it slept.
const MAX_WAIT_MS = 5_000

/**
 * Calls `onTick` as each minute begins, every few seconds in between, and when
 * the page is shown again. Returns a function that stops it.
 */
export function followClock(onTick: () => void): () => void {
	let timeoutId: ReturnType<typeof setTimeout>

	const scheduleNextTick = () => {
		const untilNextMinute = MINUTE_MS - (getCurrentTimestamp() % MINUTE_MS)
		timeoutId = setTimeout(handleTick, Math.min(untilNextMinute, MAX_WAIT_MS))
	}
	const handleTick = () => {
		clearTimeout(timeoutId)
		scheduleNextTick()
		onTick()
	}

	scheduleNextTick()
	document.addEventListener('visibilitychange', handleTick)
	document.addEventListener('resume', handleTick)
	window.addEventListener('focus', handleTick)
	window.addEventListener('pageshow', handleTick)

	return () => {
		clearTimeout(timeoutId)
		document.removeEventListener('visibilitychange', handleTick)
		document.removeEventListener('resume', handleTick)
		window.removeEventListener('focus', handleTick)
		window.removeEventListener('pageshow', handleTick)
	}
}
