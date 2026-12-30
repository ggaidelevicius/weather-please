const SAMPLE_COUNT = 12
// More than one refresh in ten was missed.
const LATE_RATIO = 1.1
const LONGEST_REFRESH_MS = 250
// Slower than about 30 frames a second would look choppy.
const LONGEST_FRAME_MS = 34
const SLOWEST_SHARE = 4
const FIRST_PATIENCE = 1
const SHORTEST_PATIENCE = 4
const LONGEST_PATIENCE = 64
// About a second of missed refreshes that drawing less has not helped.
const DOUBTFUL_SAMPLES = 8

/**
 * Lets a scene draw at every refresh of the display, but only while the page
 * keeps up. When refreshes are missed, the scene draws at every second one, then
 * every fourth, which leaves the graphics card free for whatever else is moving.
 * It speeds up again once the page is smooth, and waits longer each time that
 * turns out to be too soon.
 */
export function createPacer() {
	/** The scene draws one refresh out of this many. */
	let share = SLOWEST_SHARE
	let refresh = Number.POSITIVE_INFINITY
	let hasDoubtedRefresh = false
	let patience = FIRST_PATIENCE
	let calmSamples = 0
	let helplessSamples = 0
	let hasJustSpedUp = false
	let skipped = 0
	let count = 0
	let total = 0

	const slowDown = (average: number) => {
		calmSamples = 0
		if (share < SLOWEST_SHARE && refresh * share * 2 <= LONGEST_FRAME_MS) {
			patience = hasJustSpedUp
				? Math.min(Math.max(patience, SHORTEST_PATIENCE) * 2, LONGEST_PATIENCE)
				: SHORTEST_PATIENCE
			hasJustSpedUp = false
			helplessSamples = 0
			share *= 2
			return
		}
		helplessSamples += 1
		if (helplessSamples >= DOUBTFUL_SAMPLES && !hasDoubtedRefresh) {
			// The display itself may have slowed down, for example because the window
			// moved to another one.
			hasDoubtedRefresh = true
			refresh = average
			share = 1
		}
	}

	const speedUp = () => {
		helplessSamples = 0
		calmSamples += 1
		if (calmSamples < patience) return
		calmSamples = 0
		hasJustSpedUp = share > 1
		if (share > 1) share /= 2
		else patience = SHORTEST_PATIENCE
	}

	return {
		/** Call at every refresh. Returns whether the scene should draw. */
		reportRefresh: (interval: number): boolean => {
			if (interval <= LONGEST_REFRESH_MS) {
				count += 1
				total += interval
			}
			if (count === SAMPLE_COUNT) {
				const average = total / count
				count = 0
				total = 0
				if (average * LATE_RATIO < refresh) hasDoubtedRefresh = false
				refresh = Math.min(refresh, average)
				if (average > refresh * LATE_RATIO) slowDown(average)
				else speedUp()
			}
			skipped += 1
			if (skipped < share) return false
			skipped = 0
			return true
		},
		/** Learns the display's speed again, starting slowly. */
		restart: () => {
			share = SLOWEST_SHARE
			refresh = Number.POSITIVE_INFINITY
			hasDoubtedRefresh = false
			patience = FIRST_PATIENCE
			calmSamples = 0
			helplessSamples = 0
			hasJustSpedUp = false
			count = 0
			total = 0
		},
	}
}
