import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { useCurrentMinute } from '../use-current-minute'

const EVENING = Date.UTC(2026, 11, 30, 22, 0, 10)
const MORNING = Date.UTC(2026, 11, 31, 8, 0, 10)

beforeEach(() => {
	vi.useFakeTimers()
	vi.setSystemTime(EVENING)
})

afterEach(() => {
	vi.useRealTimers()
})

it('changes only when a new minute begins', () => {
	const { result } = renderHook(useCurrentMinute)
	act(() => vi.advanceTimersByTime(49_999))
	expect(result.current).toBe(EVENING)
	act(() => vi.advanceTimersByTime(1))
	expect(result.current).toBe(EVENING + 50_000)
})

it('catches up within seconds of the computer waking', () => {
	const { result } = renderHook(useCurrentMinute)
	vi.setSystemTime(MORNING)
	act(() => vi.advanceTimersByTime(5_000))
	expect(result.current).toBe(MORNING + 5_000)
})
