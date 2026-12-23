import { describe, expect, it } from 'vitest'

import { createQualityController } from '../quality'

const reportFrames = (
	quality: ReturnType<typeof createQualityController>,
	{ count = 150, delta }: { count?: number; delta: number },
) => {
	for (let index = 0; index < count; index += 1) {
		if (quality.reportFrame(delta)) return true
	}
	return false
}

describe('scene quality', () => {
	it('keeps full resolution while frames are quick', () => {
		const quality = createQualityController()
		expect(reportFrames(quality, { count: 2_000, delta: 16.7 })).toBe(false)
		expect(quality.getScale()).toBe(1)
	})

	it('lowers the resolution until frames are quick enough', () => {
		const quality = createQualityController()
		expect(reportFrames(quality, { delta: 50 })).toBe(true)
		expect(quality.getScale()).toBe(0.75)
		quality.restart()
		expect(reportFrames(quality, { delta: 30 })).toBe(true)
		expect(quality.getScale()).toBeCloseTo(0.5625)
		quality.restart()
		expect(reportFrames(quality, { count: 2_000, delta: 17 })).toBe(false)
	})

	it('restores the sharper picture when lowering it does not help', () => {
		const quality = createQualityController()
		reportFrames(quality, { delta: 33.3 })
		expect(quality.getScale()).toBe(0.75)
		quality.restart()
		expect(reportFrames(quality, { delta: 33.3 })).toBe(true)
		expect(quality.getScale()).toBe(1)
		quality.restart()
		expect(reportFrames(quality, { count: 2_000, delta: 33.3 })).toBe(false)
	})

	it('ignores the gap left by a hidden tab', () => {
		const quality = createQualityController()
		for (let index = 0; index < 400; index += 1) {
			expect(quality.reportFrame(index % 2 ? 16.7 : 5_000)).toBe(false)
		}
		expect(quality.getScale()).toBe(1)
	})
})
