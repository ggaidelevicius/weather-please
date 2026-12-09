import { z } from 'zod'

import { CalendarAccountCategory } from '../model/account-category'
import { CalendarProvider } from '../model/calendar-provider'

export type PendingWebAuth = z.infer<typeof pendingWebAuthSchema>

export type StoredCalendarAccount = z.infer<typeof storedAccountSchema>

export const CALENDAR_CONNECTION_STORAGE_KEY =
	'weather-please:microsoft-calendar-connection'

export const readStoredCalendarAccounts = ({
	fallbackAccounts = [],
}: Readonly<{
	fallbackAccounts?: readonly StoredCalendarAccount[]
}> = {}): StoredCalendarAccount[] => {
	if (typeof window === 'undefined') {
		return [...fallbackAccounts]
	}

	try {
		const storedValue = localStorage.getItem(CALENDAR_CONNECTION_STORAGE_KEY)
		if (storedValue === null) {
			return []
		}

		const value: unknown = JSON.parse(storedValue)
		const storedConnections = storedConnectionsSchema.safeParse(value)
		if (storedConnections.success) {
			return storedConnections.data.accounts
		}

		const legacyTokens = legacyStoredTokensSchema.safeParse(value)
		if (legacyTokens.success) {
			return [
				{
					...legacyTokens.data,
					accountId: `legacy:${legacyTokens.data.accountLabel ?? 'account'}`,
					category: CalendarAccountCategory.Personal,
					isSessionExpired: false,
					provider: CalendarProvider.Microsoft,
				},
			]
		}
	} catch {
		// Keep a live connection usable when storage is blocked or malformed.
	}

	return [...fallbackAccounts]
}

export const writeStoredCalendarAccounts = (
	accounts: readonly StoredCalendarAccount[],
): boolean => {
	if (typeof window === 'undefined') {
		return false
	}

	try {
		return accounts.length === 0
			? removeStoredValue(localStorage, CALENDAR_CONNECTION_STORAGE_KEY)
			: writeStoredValue(localStorage, CALENDAR_CONNECTION_STORAGE_KEY, {
					accounts,
				})
	} catch {
		return false
	}
}

// The pending web auth state lives in sessionStorage because it only needs to
// survive the round trip to Microsoft's consent page in the same tab.
export const readPendingWebAuth = (): null | PendingWebAuth =>
	typeof window === 'undefined'
		? null
		: readStoredValue(
				sessionStorage,
				PENDING_AUTH_STORAGE_KEY,
				pendingWebAuthSchema,
			)

export const writePendingWebAuth = (pendingAuth: PendingWebAuth) => {
	writeStoredValue(sessionStorage, PENDING_AUTH_STORAGE_KEY, pendingAuth)
}

export const clearPendingWebAuth = () => {
	removeStoredValue(sessionStorage, PENDING_AUTH_STORAGE_KEY)
}

const PENDING_AUTH_STORAGE_KEY = 'weather-please:microsoft-auth-pending'

const storedAccountSchema = z
	.object({
		accessToken: z.string(),
		accountId: z.string().min(1),
		accountLabel: z.string().nullable(),
		category: z.enum(CalendarAccountCategory),
		expiresAt: z.number(),
		isSessionExpired: z.boolean(),
		// Accounts persisted before multi-provider support are all Microsoft.
		provider: z.enum(CalendarProvider).default(CalendarProvider.Microsoft),
		refreshToken: z.string().nullable(),
		sessionId: z.string().min(1).optional(),
		shouldShowGoogleReconnectNotice: z.boolean().optional(),
	})
	.refine(
		(account) =>
			account.provider === CalendarProvider.Google ||
			account.accessToken.length > 0,
	)

const storedConnectionsSchema = z.object({
	accounts: z.array(storedAccountSchema),
})

// Shape persisted by versions that supported a single connection.
const legacyStoredTokensSchema = z.object({
	accessToken: z.string().min(1),
	accountLabel: z.string().nullable(),
	expiresAt: z.number(),
	refreshToken: z.string().nullable(),
})

const pendingWebAuthSchema = z.object({
	codeVerifier: z.string().min(1),
	provider: z.enum(CalendarProvider),
	redirectUri: z.string().min(1),
	state: z.string().min(1),
})

const readStoredValue = <T>(
	storage: Storage,
	key: string,
	schema: z.ZodType<T>,
): null | T => {
	try {
		const storedValue = storage.getItem(key)
		if (!storedValue) {
			return null
		}

		const parsed = schema.safeParse(JSON.parse(storedValue))

		return parsed.success ? parsed.data : null
	} catch {
		return null
	}
}

const writeStoredValue = (storage: Storage, key: string, value: unknown) => {
	if (typeof window === 'undefined') {
		return false
	}

	try {
		storage.setItem(key, JSON.stringify(value))
		return true
	} catch {
		// Storage can be unavailable (private browsing, quota); the connection
		// then simply does not persist across new tabs.
		return false
	}
}

const removeStoredValue = (storage: Storage, key: string) => {
	if (typeof window === 'undefined') {
		return false
	}

	try {
		storage.removeItem(key)
		return true
	} catch {
		// Ignore unavailable storage; nothing to remove in that case.
		return false
	}
}
