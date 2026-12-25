import { getCurrentInstant } from '../shared/lib/time'
import { prisma } from './prisma'

export type RateLimitResult = { ok: false; retryAfter: number } | { ok: true }

type RateLimitOptions = {
	headers: Headers
	scope: RateLimitScope
}

type RateLimitRule = {
	maxRequests: number
	windowMs: number
}

type RateLimitScope = 'server-action'

const RATE_LIMIT_RULES: Record<RateLimitScope, RateLimitRule> = {
	'server-action': {
		maxRequests: 5,
		// Server action limiter for form submissions
		windowMs: 60 * 60 * 1000, // 1 hour
	},
}

export const getClientIdentifier = (headers: Headers): null | string => {
	const forwardedFor = headers.get('x-forwarded-for')
	if (forwardedFor) {
		const [ip] = forwardedFor.split(',')
		if (ip?.trim()) return ip.trim()
	}

	const realIp = headers.get('x-real-ip') || headers.get('cf-connecting-ip')
	return realIp?.trim() || null
}

const buildRateLimitKey = ({
	headers,
	scope,
}: RateLimitOptions): null | string => {
	const ip = getClientIdentifier(headers)
	if (!ip) {
		return null
	}

	return `${scope}:ip:${ip}`
}

export const enforceRateLimit = async (
	options: RateLimitOptions,
): Promise<RateLimitResult> => {
	const key = buildRateLimitKey(options)

	// Fail closed: if we can't identify the client, reject the request
	if (!key) {
		return { ok: false, retryAfter: 60 }
	}

	const rule = RATE_LIMIT_RULES[options.scope]
	const now = getCurrentInstant()
	const windowStart = new Date(now.epochMilliseconds - rule.windowMs)

	try {
		// Serializable isolation prevents concurrent requests from both passing
		// the count check; a serialization conflict rejects and fails closed below.
		const result = await prisma.transaction(
			async (tx) => {
				const recentEntries = tx.orm.public.RateLimitEntry.where({
					key,
				}).where((entry) => entry.createdAt.gte(windowStart))

				// Count requests in the current window
				const { recentCount } = await recentEntries.aggregate((aggregate) => ({
					recentCount: aggregate.count(),
				}))

				if (recentCount >= rule.maxRequests) {
					// Find the oldest entry in the window to calculate retry time
					const oldestEntry = await recentEntries
						.orderBy((entry) => entry.createdAt.asc())
						.first()

					const retryAfter = oldestEntry
						? Math.max(
								1,
								Math.ceil(
									(oldestEntry.createdAt.getTime() +
										rule.windowMs -
										now.epochMilliseconds) /
										1000,
								),
							)
						: Math.ceil(rule.windowMs / 1000)

					return { ok: false as const, retryAfter }
				}

				// Record this request
				await tx.orm.public.RateLimitEntry.create({ key })

				return { ok: true as const }
			},
			{ isolationLevel: 'Serializable' },
		)

		// Probabilistic cleanup: ~1% of requests trigger cleanup
		// This spreads the cleanup load across requests
		if (Math.random() < 0.01) {
			cleanupExpiredEntries().catch(() => {
				// Ignore cleanup errors - they shouldn't affect the request
			})
		}

		return result
	} catch (error) {
		// If database fails, fail closed for security
		console.error('Rate limit check failed:', error)
		return { ok: false, retryAfter: 60 }
	}
}

/**
 * Cleanup expired rate limit entries.
 * Called probabilistically during normal requests.
 */
const cleanupExpiredEntries = async (): Promise<void> => {
	// Delete entries older than the longest window (1 hour currently)
	const maxWindowMs = Math.max(
		...Object.values(RATE_LIMIT_RULES).map((r) => r.windowMs),
	)
	const cutoff = new Date(getCurrentInstant().epochMilliseconds - maxWindowMs)

	await prisma.orm.public.RateLimitEntry.where((entry) =>
		entry.createdAt.lt(cutoff),
	).deleteAndCount()
}

export type { RateLimitScope }
