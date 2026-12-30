import { describe, expect, it } from 'vitest'

import { createPacer } from '../pacer'

const REFRESH = 1000 / 120

/** Returns the share of refreshes that were drawn. */
const run = (
	pacer: ReturnType<typeof createPacer>,
	{
		count = 240,
		getInterval = () => REFRESH,
	}: { count?: number; getInterval?: (share: number) => number } = {},
) => {
	let drawn = 0
	let recent: boolean[] = []
	for (let index = 0; index < count; index += 1) {
		const share = recent.filter(Boolean).length / Math.max(1, recent.length)
		const isDrawn = pacer.reportRefresh(getInterval(share))
		recent = [...recent.slice(-7), isDrawn]
		if (isDrawn) drawn += 1
	}
	return drawn / count
}

describe('pacing a scene', () => {
	it('starts slowly, then draws every refresh', () => {
		const pacer = createPacer()
		expect(run(pacer, { count: 12 })).toBeLessThan(0.5)
		run(pacer, { count: 36 })
		expect(run(pacer)).toBe(1)
	})

	it('draws every refresh of slower displays too', () => {
		const pacer = createPacer()
		run(pacer, { count: 48, getInterval: () => 1000 / 60 })
		expect(run(pacer, { getInterval: () => 1000 / 60 })).toBe(1)
	})

	it('gives way while the page misses refreshes, then speeds up again', () => {
		const pacer = createPacer()
		run(pacer)
		expect(run(pacer, { count: 60, getInterval: () => 12 })).toBeLessThan(0.75)
		run(pacer, { count: 1_000 })
		expect(run(pacer)).toBe(1)
	})

	it('settles near the rate that a slow graphics card can manage', () => {
		const pacer = createPacer()
		// Drawing more than every second refresh makes the page late.
		const getInterval = (share: number) => (share > 0.6 ? 14 : REFRESH)
		run(pacer, { count: 3_000, getInterval })
		const drawn = run(pacer, { count: 3_000, getInterval })
		expect(drawn).toBeGreaterThan(0.4)
		expect(drawn).toBeLessThan(0.6)
	})

	it('never draws fewer than about 30 frames a second', () => {
		const pacer = createPacer()
		run(pacer, { getInterval: () => 1000 / 60 })
		let isLate = false
		const drawn = run(pacer, {
			count: 36,
			getInterval: () => {
				isLate = !isLate
				return isLate ? 1000 / 30 : 1000 / 60
			},
		})
		expect(drawn).toBeGreaterThanOrEqual(0.5)
	})

	it('learns a new speed when the display changes', () => {
		const pacer = createPacer()
		run(pacer)
		run(pacer, { count: 180, getInterval: () => 1000 / 60 })
		expect(run(pacer, { getInterval: () => 1000 / 60 })).toBe(1)
	})

	it('ignores the gap left by a hidden tab', () => {
		const pacer = createPacer()
		run(pacer)
		pacer.reportRefresh(60_000)
		expect(run(pacer)).toBe(1)
	})
})
