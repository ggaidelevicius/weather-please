import { getCurrentTimestamp } from '../../../shared/lib/time'
import { smoothstep } from './drawing'

// Shaders work with 32-bit numbers, which are too coarse for smooth motion
// beyond about a day's worth of seconds.
const DAY_SECONDS = 86_400
const DAY_FADE_SECONDS = 1.2

export type SharedClock = {
	/** Takes how long the scene has been showing, in seconds. */
	getSeconds: (age: number) => number
}

/**
 * Starts a scene at the Unix time, counted from midnight UTC, so a new tab shows
 * the same moment as the one before it. From then on, time only passes while the
 * scene shows. Browsers show the last picture of a tab for an instant when it is
 * opened again, so catching up with the other tabs would look like a flash.
 */
export function createSharedClock(): SharedClock {
	let start = 0
	return {
		getSeconds: (age) => {
			// A tab can load long before it is first shown.
			if (age === 0)
				start = (getCurrentTimestamp() % (DAY_SECONDS * 1000)) / 1000
			return (start + age) % DAY_SECONDS
		},
	}
}

/** Fades a scene out and back in at midnight UTC, when the time starts over. */
export const getDayFade = (seconds: number): number =>
	smoothstep(Math.min(seconds, DAY_SECONDS - seconds) / DAY_FADE_SECONDS)
