import { getCurrentTimestamp } from '../../../shared/lib/time'
import { smoothstep } from './drawing'

// Shaders work with 32-bit numbers, which are too coarse for smooth motion
// beyond about a day's worth of seconds.
const DAY_SECONDS = 86_400
const DAY_FADE_SECONDS = 1.2
/** Waking from sleep, or a corrected clock, can move the time by more. */
const MAX_DRIFT_MS = 100

export type SharedClock = {
	/** Takes the timestamp of a frame, so that motion stays even. */
	getSeconds: (frameTime?: number) => number
}

/**
 * The Unix time, counted from midnight UTC. Every tab, on every computer, reads
 * the same time from it, so they all show the same moment of a scene.
 */
export function createSharedClock(): SharedClock {
	let offset: null | number = null
	return {
		getSeconds: (frameTime = performance.now()) => {
			const latestOffset = getCurrentTimestamp() - performance.now()
			if (offset === null || Math.abs(latestOffset - offset) > MAX_DRIFT_MS) {
				offset = latestOffset
			}
			return ((offset + frameTime) % (DAY_SECONDS * 1000)) / 1000
		},
	}
}

/** Fades a scene out and back in at midnight UTC, when the time starts over. */
export const getDayFade = (seconds: number): number =>
	smoothstep(Math.min(seconds, DAY_SECONDS - seconds) / DAY_FADE_SECONDS)
