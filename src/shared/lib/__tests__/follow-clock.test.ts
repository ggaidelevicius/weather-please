// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { followClock } from '../follow-clock'

beforeEach(() => {
	vi.useFakeTimers()
	vi.setSystemTime(Date.UTC(2026, 11, 30, 23, 59, 58))
})

afterEach(() => {
	vi.useRealTimers()
})

describe('followClock', () => {
	it('ticks exactly as a minute begins', () => {
		const onTick = vi.fn()
		const stop = followClock(onTick)
		vi.advanceTimersByTime(1_999)
		expect(onTick).not.toHaveBeenCalled()
		vi.advanceTimersByTime(1)
		expect(onTick).toHaveBeenCalledOnce()
		stop()
	})

	it('never waits longer than a few seconds, so sleep cannot delay it', () => {
		const onTick = vi.fn()
		const stop = followClock(onTick)
		vi.setSystemTime(Date.UTC(2026, 11, 31, 8, 0, 1))
		vi.advanceTimersByTime(5_000)
		expect(onTick).toHaveBeenCalled()
		stop()
	})

	it.each([
		['visibilitychange', () => document],
		['resume', () => document],
		['focus', () => window],
		['pageshow', () => window],
	])('ticks at once on %s, and stops cleanly', (type, getTarget) => {
		const onTick = vi.fn()
		const stop = followClock(onTick)
		getTarget().dispatchEvent(new Event(type))
		expect(onTick).toHaveBeenCalledOnce()
		expect(vi.getTimerCount()).toBe(1)

		stop()
		getTarget().dispatchEvent(new Event(type))
		expect(onTick).toHaveBeenCalledOnce()
		expect(vi.getTimerCount()).toBe(0)
	})
})
