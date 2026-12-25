import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { prisma } from '../prisma'
import { enforceRateLimit } from '../rate-limit'

type EntryFilter = (entry: {
	createdAt: { gte: (value: Date) => unknown }
}) => unknown

const rateLimitEntry = vi.hoisted(() => ({
	aggregate: vi.fn(),
	create: vi.fn(),
	deleteAndCount: vi.fn(),
	first: vi.fn(),
	orderBy: vi.fn(),
	where: vi.fn(),
}))

// Mock Prisma
vi.mock('../prisma', () => {
	const orm = { public: { RateLimitEntry: rateLimitEntry } }
	return {
		prisma: {
			orm,
			transaction: vi.fn(
				(work: (client: { orm: typeof orm }) => Promise<unknown>) =>
					work({ orm }),
			),
		},
	}
})

describe('enforceRateLimit', () => {
	let testCounter = 0

	beforeEach(() => {
		testCounter++
		vi.clearAllMocks()
		rateLimitEntry.orderBy.mockReturnValue(rateLimitEntry)
		rateLimitEntry.where.mockReturnValue(rateLimitEntry)
	})

	afterEach(() => {
		vi.clearAllMocks()
		vi.useRealTimers()
	})

	// Helper to create mock headers with IP
	const createHeaders = (ip: string) => {
		const headers = new Headers()
		headers.set('x-forwarded-for', ip)
		return headers
	}

	it('allows first request from new IP', async () => {
		const headers = createHeaders(`192.168.1.${testCounter}`)

		// Mock transaction to allow request (count < limit)
		vi.mocked(prisma.transaction).mockResolvedValueOnce({ ok: true })

		const result = await enforceRateLimit({
			headers,
			scope: 'server-action',
		})

		expect(result.ok).toBe(true)
	})

	it('blocks request when limit is exceeded', async () => {
		const headers = createHeaders(`192.168.2.${testCounter}`)

		// Mock transaction to block request (count >= limit)
		vi.mocked(prisma.transaction).mockResolvedValueOnce({
			ok: false,
			retryAfter: 3600,
		})

		const result = await enforceRateLimit({
			headers,
			scope: 'server-action',
		})

		expect(result.ok).toBe(false)
		expect(result.ok === false && result.retryAfter).toBeGreaterThan(0)
	})

	it('parses x-forwarded-for header correctly', async () => {
		const headers = new Headers()
		headers.set('x-forwarded-for', '192.168.3.1, 10.0.0.1, 172.16.0.1')

		vi.mocked(prisma.transaction).mockResolvedValueOnce({ ok: true })

		await enforceRateLimit({
			headers,
			scope: 'server-action',
		})

		// Verify the transaction was called (which means IP was parsed)
		expect(prisma.transaction).toHaveBeenCalled()
	})

	it('fails closed when IP cannot be identified', async () => {
		const headers = new Headers() // No IP headers

		const result = await enforceRateLimit({
			headers,
			scope: 'server-action',
		})

		expect(result.ok).toBe(false)
		expect(result.ok === false && result.retryAfter).toBe(60)
	})

	it('fails closed on database error', async () => {
		const headers = createHeaders(`192.168.4.${testCounter}`)

		// Mock database error
		vi.mocked(prisma.transaction).mockRejectedValueOnce(
			new Error('Database connection failed'),
		)

		const result = await enforceRateLimit({
			headers,
			scope: 'server-action',
		})

		expect(result.ok).toBe(false)
		expect(result.ok === false && result.retryAfter).toBe(60)
	})

	it('handles x-real-ip header as fallback', async () => {
		const headers = new Headers()
		headers.set('x-real-ip', `192.168.5.${testCounter}`)

		vi.mocked(prisma.transaction).mockResolvedValueOnce({ ok: true })

		await enforceRateLimit({
			headers,
			scope: 'server-action',
		})

		expect(prisma.transaction).toHaveBeenCalled()
	})

	it('handles cf-connecting-ip header for Cloudflare', async () => {
		const headers = new Headers()
		headers.set('cf-connecting-ip', `192.168.6.${testCounter}`)

		vi.mocked(prisma.transaction).mockResolvedValueOnce({ ok: true })

		await enforceRateLimit({
			headers,
			scope: 'server-action',
		})

		expect(prisma.transaction).toHaveBeenCalled()
	})

	it('prioritizes x-forwarded-for over other headers', async () => {
		const headers = new Headers()
		headers.set('x-forwarded-for', `192.168.7.${testCounter}`)
		headers.set('x-real-ip', '10.0.0.1')
		headers.set('cf-connecting-ip', '172.16.0.1')

		vi.mocked(prisma.transaction).mockResolvedValueOnce({ ok: true })

		await enforceRateLimit({
			headers,
			scope: 'server-action',
		})

		// The key should be based on the first IP in x-forwarded-for
		expect(prisma.transaction).toHaveBeenCalled()
	})

	it('passes an absolute one-hour window to the database across a DST transition', async () => {
		vi.useFakeTimers()
		vi.setSystemTime(
			Temporal.Instant.from('2026-11-01T06:30:00Z').epochMilliseconds,
		)
		rateLimitEntry.aggregate.mockResolvedValueOnce({ recentCount: 0 })

		expect(
			await enforceRateLimit({
				headers: createHeaders('192.168.8.1'),
				scope: 'server-action',
			}),
		).toEqual({ ok: true })
		const key = 'server-action:ip:192.168.8.1'
		expect(rateLimitEntry.where).toHaveBeenCalledWith({ key })
		const filterByTime: EntryFilter = rateLimitEntry.where.mock.calls[1]?.[0]
		const gte = vi.fn()
		filterByTime({ createdAt: { gte } })
		expect(gte).toHaveBeenCalledWith(new Date('2026-11-01T05:30:00Z'))
		expect(rateLimitEntry.create).toHaveBeenCalledWith({ key })
		expect(prisma.transaction).toHaveBeenCalledWith(expect.any(Function), {
			isolationLevel: 'Serializable',
		})
	})

	it('calculates retry seconds from the database timestamp and current instant', async () => {
		vi.useFakeTimers()
		vi.setSystemTime(
			Temporal.Instant.from('2026-11-01T06:30:00Z').epochMilliseconds,
		)
		rateLimitEntry.aggregate.mockResolvedValueOnce({ recentCount: 5 })
		rateLimitEntry.first.mockResolvedValueOnce({
			createdAt: new Date('2026-11-01T05:31:30Z'),
		})

		expect(
			await enforceRateLimit({
				headers: createHeaders('192.168.8.2'),
				scope: 'server-action',
			}),
		).toEqual({ ok: false, retryAfter: 90 })
	})
})
