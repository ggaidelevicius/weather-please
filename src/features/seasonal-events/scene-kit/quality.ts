const SLOW_FRAME_MS = 22
const SAMPLE_COUNT = 120
const SETTLING_FRAMES = 30
const LONGEST_FRAME_MS = 250
const STEP = 0.75
const MIN_SCALE = 0.45
const WORTHWHILE_GAIN = 0.9

/**
 * Lowers the resolution when frames are slow. If that does not help, something
 * else limits the frame rate, such as Chrome's Energy Saver, so the sharper
 * picture comes back and stays.
 */
export function createQualityController() {
	let scale = 1
	let framesToSkip = SETTLING_FRAMES
	let isSettled = false
	let previous: null | { average: number; scale: number } = null
	let count = 0
	let total = 0

	return {
		getScale: () => scale,
		/** Returns true when the scale has changed. */
		reportFrame: (delta: number): boolean => {
			if (isSettled || delta > LONGEST_FRAME_MS) return false
			if (framesToSkip > 0) {
				framesToSkip -= 1
				return false
			}
			count += 1
			total += delta
			if (count < SAMPLE_COUNT) return false

			const average = total / count
			count = 0
			total = 0
			if (previous && average > previous.average * WORTHWHILE_GAIN) {
				scale = previous.scale
				isSettled = true
				return true
			}
			previous = null
			if (average <= SLOW_FRAME_MS || scale * STEP < MIN_SCALE) return false

			previous = { average, scale }
			scale *= STEP
			return true
		},
		/** Ignores the next few frames, which preparing a scene slows down. */
		restart: () => {
			framesToSkip = SETTLING_FRAMES
			count = 0
			total = 0
		},
	}
}
