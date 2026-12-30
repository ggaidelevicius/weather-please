import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createSharedClock, getDayFade } from '../shared-clock'
import { mockUnixTime, SHARED_START_SECONDS } from './scene-test-kit'

beforeEach(() => {
	vi.spyOn(performance, 'now').mockReturnValue(0)
	mockUnixTime()
})

afterEach(() => vi.restoreAllMocks())

describe('the clock that tabs share', () => {
	it('starts at the Unix time, counted from midnight UTC', () => {
		const clock = createSharedClock()
		expect(clock.getSeconds(0)).toBe(SHARED_START_SECONDS)
		expect(clock.getSeconds(0.25)).toBe(SHARED_START_SECONDS + 0.25)
	})

	it('waits for the scene to show, then follows only its age', () => {
		const clock = createSharedClock()
		clock.getSeconds(0)
		mockUnixTime(SHARED_START_SECONDS + 600)
		expect(clock.getSeconds(0)).toBe(SHARED_START_SECONDS + 600)
		mockUnixTime(SHARED_START_SECONDS + 9_000)
		expect(clock.getSeconds(2)).toBe(SHARED_START_SECONDS + 602)
	})

	it('starts over at midnight UTC, when the scene has faded out', () => {
		mockUnixTime(86_400 + 3)
		expect(createSharedClock().getSeconds(0)).toBe(3)
		expect(getDayFade(0)).toBe(0)
		expect(getDayFade(86_399.99)).toBeLessThan(0.01)
		expect(getDayFade(3)).toBe(1)
		expect(getDayFade(SHARED_START_SECONDS)).toBe(1)
	})
})
