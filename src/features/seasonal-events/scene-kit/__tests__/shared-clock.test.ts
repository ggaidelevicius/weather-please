import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createSharedClock, getDayFade } from '../shared-clock'
import { mockUnixTime, SHARED_START_SECONDS } from './scene-test-kit'

beforeEach(() => {
	vi.spyOn(performance, 'now').mockReturnValue(0)
	mockUnixTime()
})

afterEach(() => vi.restoreAllMocks())

describe('the clock that tabs share', () => {
	it('counts seconds from midnight UTC, following the time of each frame', () => {
		const clock = createSharedClock()
		expect(clock.getSeconds()).toBe(SHARED_START_SECONDS)
		expect(clock.getSeconds(250)).toBe(SHARED_START_SECONDS + 0.25)
	})

	it('ignores small differences between clocks, and follows large ones', () => {
		const clock = createSharedClock()
		clock.getSeconds()
		mockUnixTime(SHARED_START_SECONDS + 0.05)
		expect(clock.getSeconds()).toBe(SHARED_START_SECONDS)
		// The computer slept, which stops `performance.now` in some browsers.
		mockUnixTime(SHARED_START_SECONDS + 600)
		expect(clock.getSeconds()).toBe(SHARED_START_SECONDS + 600)
	})

	it('starts over at midnight UTC, when the scene has faded out', () => {
		mockUnixTime(86_400 + 3)
		expect(createSharedClock().getSeconds()).toBe(3)
		expect(getDayFade(0)).toBe(0)
		expect(getDayFade(86_399.99)).toBeLessThan(0.01)
		expect(getDayFade(3)).toBe(1)
		expect(getDayFade(SHARED_START_SECONDS)).toBe(1)
	})
})
