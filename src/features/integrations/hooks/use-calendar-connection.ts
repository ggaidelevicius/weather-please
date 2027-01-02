import type { Dispatch, RefObject, SetStateAction } from 'react'

import {
	useEffect,
	useEffectEvent,
	useRef,
	useState,
	useSyncExternalStore,
} from 'react'

import type { ProviderTokens } from '../lib/provider-tokens'
import type { CalendarEventsUpdate } from '../lib/shared-calendar-events'
import type { CalendarEvent } from '../model/calendar-event'

import { AsyncStatus } from '../../../shared/hooks/async-status'
import { isFirefox } from '../../../shared/lib/browser'
import {
	invalidateCalendarResources,
	keepStoredCalendarResources,
	readSharedResource,
	requestSharedResource,
	runWithSharedLock,
} from '../../../shared/lib/shared-resource'
import {
	getCurrentTimestamp,
	getSystemTimeZone,
} from '../../../shared/lib/time'
import {
	getAuthRedirectUri,
	hasExtensionAuthSupport,
	launchExtensionAuthFlow,
} from '../lib/auth-environment'
import { CalendarReauthRequiredError } from '../lib/calendar-reauth-error'
import {
	CALENDAR_CONNECTION_STORAGE_KEY,
	clearPendingWebAuth,
	readPendingWebAuth,
	readStoredCalendarAccounts,
	type StoredCalendarAccount,
	writePendingWebAuth,
	writeStoredCalendarAccounts,
} from '../lib/connection-storage'
import {
	connectGoogleAccount,
	disconnectGoogleAccount,
	getGoogleAccessToken,
	isGoogleAuthConfigured,
} from '../lib/google-auth'
import { fetchUpcomingGoogleCalendarEvents } from '../lib/google-calendar'
import {
	buildMicrosoftAuthorizeUrl,
	exchangeMicrosoftAuthorizationCode,
	isMicrosoftAuthConfigured,
	refreshMicrosoftTokens,
} from '../lib/microsoft-auth'
import { fetchUpcomingCalendarEvents } from '../lib/microsoft-calendar'
import { parseAuthCallbackCode } from '../lib/oauth-callback'
import { createPkcePair, createRandomState } from '../lib/pkce'
import {
	createCalendarEventsStore,
	getAccountEventsKey,
	getAccountEventsPrefix,
	getCalendarEventsIdentity,
	getSessionEventsPrefix,
	isAccountEventsCurrent,
	sharedAccountEventsSchema,
} from '../lib/shared-calendar-events'
import { CalendarAccountCategory } from '../model/account-category'
import {
	CALENDAR_PROVIDERS,
	CalendarProvider,
} from '../model/calendar-provider'

export enum CalendarConnectionError {
	AuthFailed = 'auth-failed',
	EventsFailed = 'events-failed',
}

export type CalendarAccountSummary = {
	accountId: string
	accountLabel: null | string
	category: CalendarAccountCategory
	isSessionExpired: boolean
	provider: CalendarProvider
}

export type CalendarConnection = {
	accounts: CalendarAccountSummary[]
	configuredProviders: CalendarProvider[]
	connect: (provider: CalendarProvider) => Promise<void>
	disconnect: (accountId: string) => void
	dismissGoogleReconnectNotice: () => void
	error: CalendarConnectionError | null
	events: CalendarEvent[]
	eventsStatus: AsyncStatus
	isConnecting: boolean
	/** Whether an account's events have never loaded, and now are. */
	isLoadingFirstEvents: boolean
	retryEvents: () => void
	setAccountCategory: (
		accountId: string,
		category: CalendarAccountCategory,
	) => void
	shouldShowGoogleReconnectNotice: boolean
}

export const useCalendarConnection = (): CalendarConnection => {
	const [accounts, setAccounts] = useState<StoredCalendarAccount[]>(
		readStoredCalendarAccounts,
	)
	const [isConnecting, setIsConnecting] = useState(false)
	const [error, setError] = useState<CalendarConnectionError | null>(null)
	const [eventsStatus, setEventsStatus] = useState(AsyncStatus.Idle)
	const accountsRef = useRef(accounts)
	const storedAccountsRef = useRef(accounts)
	const lastEventsFetchAtRef = useRef(0)
	const hasHydratedRef = useRef(false)
	const requestsRef = useRef({
		controller: null as AbortController | null,
		generation: 0,
		isMounted: true,
	})

	useEffect(() => {
		keepStoredCalendarResources(
			accountsRef.current
				.filter((account) => !account.isSessionExpired)
				.map(getSessionEventsPrefix),
		)
		const requests = requestsRef.current
		requests.isMounted = true
		const connectionState = {
			accountsRef,
			lastEventsFetchAtRef,
			requestsRef,
			setAccounts,
			setError,
			setEventsStatus,
			setIsConnecting,
			storedAccountsRef,
		}
		const handleStorage = (event: StorageEvent) => {
			if (
				event.storageArea !== localStorage ||
				(event.key !== null && event.key !== CALENDAR_CONNECTION_STORAGE_KEY)
			) {
				return
			}

			const previousAccounts = accountsRef.current
			const currentAccounts = synchronizeAccounts(connectionState)
			if (!hasSameAccountSessions(previousAccounts, currentAccounts)) {
				void loadEvents(connectionState)
			}
		}
		window.addEventListener('storage', handleStorage)
		if (accountsRef.current.length > 0) {
			void loadEvents(connectionState)
		}

		if (!hasHydratedRef.current) {
			hasHydratedRef.current = true
			void completePendingWebAuth(connectionState)
		}
		return () => {
			window.removeEventListener('storage', handleStorage)
			requests.isMounted = false
			requests.generation += 1
			requests.controller?.abort()
		}
	}, [])

	// Long-lived tabs would otherwise keep showing the events fetched at
	// mount. People often come back right after changing their calendar, so
	// returning to the tab or window accepts only very recent events.
	useEffect(() => {
		const connectionState = {
			accountsRef,
			lastEventsFetchAtRef,
			requestsRef,
			setAccounts,
			setError,
			setEventsStatus,
			setIsConnecting,
			storedAccountsRef,
		}
		const refreshEventsOlderThan = (maxAgeMs: number) => {
			const isStale =
				getCurrentTimestamp() - lastEventsFetchAtRef.current > maxAgeMs
			if (
				document.visibilityState === 'visible' &&
				isStale &&
				accountsRef.current.length > 0
			) {
				void loadEvents(connectionState, { maxAgeMs })
			}
		}
		const handleReturn = () =>
			refreshEventsOlderThan(EVENTS_MAX_AGE_ON_RETURN_MS)

		const staleCheckInterval = setInterval(
			() => refreshEventsOlderThan(EVENTS_REFRESH_INTERVAL_MS),
			EVENTS_STALE_CHECK_INTERVAL_MS,
		)
		document.addEventListener('visibilitychange', handleReturn)
		document.addEventListener('resume', handleReturn)
		window.addEventListener('pageshow', handleReturn)
		// Coming back from a calendar app beside the browser changes only focus.
		window.addEventListener('focus', handleReturn)

		return () => {
			clearInterval(staleCheckInterval)
			document.removeEventListener('visibilitychange', handleReturn)
			document.removeEventListener('resume', handleReturn)
			window.removeEventListener('pageshow', handleReturn)
			window.removeEventListener('focus', handleReturn)
		}
	}, [])

	const connectionState: ConnectionState = {
		accountsRef,
		lastEventsFetchAtRef,
		requestsRef,
		setAccounts,
		setError,
		setEventsStatus,
		setIsConnecting,
		storedAccountsRef,
	}
	const handleSharedEventsUpdate = useEffectEvent(
		({ account, snapshot }: Readonly<CalendarEventsUpdate>) => {
			const current = synchronizeAccounts(connectionState).find(
				(candidate) =>
					candidate.accountId === account.accountId &&
					candidate.provider === account.provider,
			)
			if (
				!current ||
				!isAccountEventsCurrent({ account: current, result: snapshot.value }) ||
				getCurrentTimestamp() - snapshot.updatedAt > EVENTS_REFRESH_INTERVAL_MS
			)
				return
			lastEventsFetchAtRef.current = snapshot.updatedAt
			setEventsStatus(AsyncStatus.Success)
			setError(null)
		},
	)
	const timeZone = getSystemTimeZone()
	const [eventsStore, setEventsStore] = useState(() =>
		createCalendarEventsStore({
			accounts,
			timeZone,
		}),
	)
	if (
		eventsStore.identity !== getCalendarEventsIdentity({ accounts, timeZone })
	) {
		setEventsStore(
			createCalendarEventsStore({
				accounts,
				timeZone,
			}),
		)
	}
	const { events, isComplete } = useSyncExternalStore(
		eventsStore.subscribe,
		eventsStore.getSnapshot,
		eventsStore.getServerSnapshot,
	)

	useEffect(
		() =>
			eventsStore.subscribeToUpdates((update) =>
				handleSharedEventsUpdate(update),
			),
		[eventsStore],
	)

	const connect = async (provider: CalendarProvider) => {
		if (isConnecting) {
			return
		}

		await startConnect(connectionState, provider)
	}

	const disconnect = (accountId: string) => {
		const removedAccounts = synchronizeAccounts(connectionState).filter(
			(account) => account.accountId === accountId,
		)
		for (const account of removedAccounts) {
			invalidateCalendarResources(getAccountEventsPrefix(account))
		}
		setError(null)
		void applyAccounts(connectionState, (currentAccounts) =>
			currentAccounts.filter((account) => account.accountId !== accountId),
		)
			.then((currentAccounts) => {
				if (currentAccounts.length === 0) setEventsStatus(AsyncStatus.Idle)
				if (
					removedAccounts.some(isGoogleAccount) &&
					!currentAccounts.some(isGoogleAccount)
				) {
					return disconnectGoogleAccount()
				}
			})
			.catch((caughtError: unknown) => {
				console.error('Calendar disconnect error:', caughtError)
				setError(CalendarConnectionError.EventsFailed)
			})
	}

	const setAccountCategory = (
		accountId: string,
		category: CalendarAccountCategory,
	) => {
		void applyAccounts(connectionState, (currentAccounts) =>
			currentAccounts.map((account) =>
				account.accountId === accountId ? { ...account, category } : account,
			),
		).catch((caughtError: unknown) => {
			console.error('Calendar category update error:', caughtError)
			setError(CalendarConnectionError.EventsFailed)
		})
	}

	const dismissGoogleReconnectNotice = () => {
		void applyAccounts(connectionState, clearGoogleReconnectNotice).catch(
			(error: unknown) => {
				console.error('Could not dismiss Google Calendar notice:', error)
			},
		)
	}

	const retryEvents = () => {
		void loadEvents(connectionState, { shouldForceRefresh: true })
	}

	return {
		accounts: accounts.map(
			({ accountId, accountLabel, category, isSessionExpired, provider }) => ({
				accountId,
				accountLabel,
				category,
				isSessionExpired,
				provider,
			}),
		),
		configuredProviders: CALENDAR_PROVIDERS.filter((provider) =>
			CALENDAR_PROVIDER_ADAPTERS[provider].isConfigured(),
		),
		connect,
		disconnect,
		dismissGoogleReconnectNotice,
		error,
		events,
		eventsStatus,
		isConnecting,
		// Retries after a failure stay quiet.
		isLoadingFirstEvents:
			!isComplete && !error && eventsStatus === AsyncStatus.Loading,
		retryEvents,
		setAccountCategory,
		shouldShowGoogleReconnectNotice:
			accounts.some(
				(account) =>
					isGoogleAccount(account) &&
					account.isSessionExpired &&
					account.shouldShowGoogleReconnectNotice,
			) &&
			!accounts.some(
				(account) => isGoogleAccount(account) && !account.isSessionExpired,
			) &&
			(isGoogleAuthConfigured() || isFirefox()),
	}
}

const TOKEN_EXPIRY_SKEW_MS = 60_000
// Applies to opening a tab too, where it lets several opened in a row share one
// request.
const EVENTS_MAX_AGE_ON_RETURN_MS = 30_000
const EVENTS_REFRESH_INTERVAL_MS = 5 * 60_000
const EVENTS_STALE_CHECK_INTERVAL_MS = 60_000

type AccountLoadResult = {
	account: StoredCalendarAccount
	status: 'error' | 'obsolete' | 'paused' | 'reauth' | 'success'
}

const CALENDAR_PROVIDER_ADAPTERS = {
	[CalendarProvider.Google]: {
		fetchUpcomingEvents: fetchUpcomingGoogleCalendarEvents,
		isConfigured: isGoogleAuthConfigured,
	},
	[CalendarProvider.Microsoft]: {
		fetchUpcomingEvents: fetchUpcomingCalendarEvents,
		isConfigured: isMicrosoftAuthConfigured,
	},
}

type ConnectionState = {
	accountsRef: RefObject<StoredCalendarAccount[]>
	lastEventsFetchAtRef: RefObject<number>
	requestsRef: RefObject<{
		controller: AbortController | null
		generation: number
		isMounted: boolean
	}>
	setAccounts: Dispatch<SetStateAction<StoredCalendarAccount[]>>
	setError: Dispatch<SetStateAction<CalendarConnectionError | null>>
	setEventsStatus: Dispatch<SetStateAction<AsyncStatus>>
	setIsConnecting: Dispatch<SetStateAction<boolean>>
	storedAccountsRef: RefObject<StoredCalendarAccount[]>
}

// All accounts share one stored document, including credentials refreshed
// independently, so its latest read, merge, and write use one short lock.
const applyAccounts = (
	connectionState: ConnectionState,
	updateAccounts: (
		accounts: StoredCalendarAccount[],
	) => StoredCalendarAccount[],
	signal?: AbortSignal,
) =>
	runWithSharedLock({
		key: CALENDAR_CONNECTION_STORAGE_KEY,
		signal,
		work: () => {
			signal?.throwIfAborted()
			const previousAccounts = synchronizeAccounts(connectionState)
			const nextAccounts = updateAccounts(previousAccounts)
			connectionState.accountsRef.current = nextAccounts
			connectionState.setAccounts(nextAccounts)
			if (
				!hasSameAccounts(
					nextAccounts,
					connectionState.storedAccountsRef.current,
				) &&
				writeStoredCalendarAccounts(nextAccounts)
			) {
				connectionState.storedAccountsRef.current = nextAccounts
			}
			forgetObsoleteEvents(previousAccounts, nextAccounts)
			return nextAccounts
		},
	})

const synchronizeAccounts = (connectionState: ConnectionState) => {
	const storedAccounts = readStoredCalendarAccounts({
		fallbackAccounts: connectionState.storedAccountsRef.current,
	})
	// Unchanged storage must not discard an in-memory connection when saving
	// is unavailable, while changes from another tab remain authoritative.
	if (
		!hasSameAccounts(storedAccounts, connectionState.storedAccountsRef.current)
	) {
		const previousAccounts = connectionState.accountsRef.current
		connectionState.storedAccountsRef.current = storedAccounts
		connectionState.accountsRef.current = storedAccounts
		connectionState.setAccounts(storedAccounts)
		if (storedAccounts.every((account) => account.isSessionExpired)) {
			connectionState.setEventsStatus(AsyncStatus.Idle)
		}
		forgetObsoleteEvents(previousAccounts, storedAccounts)
	}
	return connectionState.accountsRef.current
}

const forgetObsoleteEvents = (
	previousAccounts: StoredCalendarAccount[],
	nextAccounts: StoredCalendarAccount[],
) => {
	for (const previous of previousAccounts) {
		const current = nextAccounts.find(
			(account) =>
				account.accountId === previous.accountId &&
				account.provider === previous.provider,
		)
		if (!current) {
			invalidateCalendarResources(getAccountEventsPrefix(previous))
		} else if (
			current.sessionId !== previous.sessionId ||
			(current.isSessionExpired && !previous.isSessionExpired)
		) {
			invalidateCalendarResources(getSessionEventsPrefix(previous))
		}
	}
}

const hasSameAccountCredentials = (
	account: StoredCalendarAccount,
	other: StoredCalendarAccount,
) =>
	account.accountId === other.accountId &&
	account.provider === other.provider &&
	account.accessToken === other.accessToken &&
	account.refreshToken === other.refreshToken &&
	account.expiresAt === other.expiresAt &&
	account.isSessionExpired === other.isSessionExpired &&
	account.sessionId === other.sessionId

const hasSameAccountSessions = (
	accounts: StoredCalendarAccount[],
	otherAccounts: StoredCalendarAccount[],
) =>
	accounts.length === otherAccounts.length &&
	accounts.every((account, index) =>
		hasSameAccountCredentials(account, otherAccounts[index]),
	)

const hasSameAccounts = (
	accounts: StoredCalendarAccount[],
	otherAccounts: StoredCalendarAccount[],
) =>
	hasSameAccountSessions(accounts, otherAccounts) &&
	accounts.every(
		(account, index) =>
			account.accountLabel === otherAccounts[index].accountLabel &&
			account.category === otherAccounts[index].category &&
			account.shouldShowGoogleReconnectNotice ===
				otherAccounts[index].shouldShowGoogleReconnectNotice,
	)

const isGoogleAccount = (account: StoredCalendarAccount) =>
	account.provider === CalendarProvider.Google

const clearGoogleReconnectNotice = (accounts: StoredCalendarAccount[]) =>
	accounts.map((account) =>
		isGoogleAccount(account) && account.shouldShowGoogleReconnectNotice
			? { ...account, shouldShowGoogleReconnectNotice: false }
			: account,
	)

const hasLegacyGoogleTokens = (account: StoredCalendarAccount) =>
	isGoogleAccount(account) &&
	(account.accessToken !== '' || account.refreshToken !== null)

const loadEvents = async (
	connectionState: ConnectionState,
	{
		maxAgeMs = EVENTS_MAX_AGE_ON_RETURN_MS,
		shouldForceRefresh = false,
	}: Readonly<{ maxAgeMs?: number; shouldForceRefresh?: boolean }> = {},
) => {
	const requests = connectionState.requestsRef.current
	if (!requests.isMounted) return
	const generation = ++requests.generation
	requests.controller?.abort()
	const controller = new AbortController()
	requests.controller = controller
	// Retire credentials from the previous web OAuth client under the same
	// lock used for account edits. Keep labels and categories for reconnection.
	if (synchronizeAccounts(connectionState).some(hasLegacyGoogleTokens)) {
		try {
			await applyAccounts(
				connectionState,
				(accounts) =>
					accounts.map((account) =>
						hasLegacyGoogleTokens(account)
							? {
									...account,
									accessToken: '',
									expiresAt: 0,
									isSessionExpired: true,
									refreshToken: null,
									shouldShowGoogleReconnectNotice: true,
								}
							: account,
					),
				controller.signal,
			)
		} catch (error) {
			if (!controller.signal.aborted) {
				console.error('Calendar migration failed:', error)
				connectionState.setError(CalendarConnectionError.EventsFailed)
			}
			return
		}
		if (controller.signal.aborted) return
	}
	const activeAccounts = synchronizeAccounts(connectionState).filter(
		(account) => !account.isSessionExpired,
	)
	if (activeAccounts.length === 0) {
		connectionState.setEventsStatus(AsyncStatus.Idle)
		return
	}

	connectionState.lastEventsFetchAtRef.current = getCurrentTimestamp()
	connectionState.setEventsStatus(AsyncStatus.Loading)
	const timeZone = getSystemTimeZone()
	const results = await Promise.all(
		activeAccounts.map((account) =>
			loadAccountEvents({
				account,
				connectionState,
				maxAgeMs,
				shouldForceRefresh,
				signal: controller.signal,
				timeZone,
			}),
		),
	)

	if (!requests.isMounted || requests.generation !== generation) return
	if (controller.signal.aborted) return
	const currentAccounts = synchronizeAccounts(connectionState)
	const acceptedResults = results.filter((result) => {
		const current = currentAccounts.find(
			(account) =>
				account.accountId === result.account.accountId &&
				account.provider === result.account.provider,
		)
		return (
			result.status !== 'obsolete' &&
			result.status !== 'paused' &&
			current &&
			hasSameAccountCredentials(current, result.account)
		)
	})
	const resultsByAccountId = new Map(
		acceptedResults.map((result) => [result.account.accountId, result]),
	)
	const shouldReloadAccounts = currentAccounts.some(
		(account) =>
			!account.isSessionExpired &&
			!resultsByAccountId.has(account.accountId) &&
			!results.some(
				(result) =>
					result.account.accountId === account.accountId &&
					result.status === 'paused',
			),
	)

	const hasSuccess = acceptedResults.some(
		(result) => result.status === 'success',
	)
	const hasError = acceptedResults.some((result) => result.status === 'error')
	if (hasSuccess) {
		const freshness = acceptedResults.flatMap((result) => {
			if (result.status !== 'success') return []
			const cached = readSharedResource({
				key: getAccountEventsKey({ account: result.account, timeZone }),
				schema: sharedAccountEventsSchema,
			})
			return cached ? [cached.updatedAt] : []
		})
		if (freshness.length > 0)
			connectionState.lastEventsFetchAtRef.current = Math.min(...freshness)
		connectionState.setEventsStatus(AsyncStatus.Success)
		connectionState.setError(
			hasError ? CalendarConnectionError.EventsFailed : null,
		)
	} else if (hasError) {
		connectionState.setEventsStatus(AsyncStatus.Error)
		connectionState.setError(CalendarConnectionError.EventsFailed)
	} else {
		// Every remaining account needs to be reconnected; the per-account
		// session-expired state covers the messaging.
		connectionState.setEventsStatus(AsyncStatus.Idle)
	}
	if (results.some((result) => result.status === 'paused')) {
		connectionState.lastEventsFetchAtRef.current = 0
	}
	if (shouldReloadAccounts) {
		void loadEvents(connectionState, { maxAgeMs })
	}
}

const loadAccountEvents = async ({
	account,
	connectionState,
	maxAgeMs,
	shouldForceRefresh,
	signal,
	timeZone,
}: Readonly<{
	account: StoredCalendarAccount
	connectionState: ConnectionState
	maxAgeMs: number
	shouldForceRefresh: boolean
	signal: AbortSignal
	timeZone: string
}>): Promise<AccountLoadResult> => {
	let freshAccount = account
	try {
		const result = await requestSharedResource({
			fetcher: async ({ signal: requestSignal }) => {
				const latestAccount = synchronizeAccounts(connectionState).find(
					(candidate) =>
						candidate.accountId === account.accountId &&
						candidate.provider === account.provider,
				)
				if (!latestAccount) throw new CalendarAccountChangedError()
				freshAccount = latestAccount
				try {
					if (freshAccount.isSessionExpired)
						throw new CalendarReauthRequiredError()
					const adapter = CALENDAR_PROVIDER_ADAPTERS[account.provider]
					const resolveToken = async (rejectedToken?: string) => {
						if (isGoogleAccount(freshAccount)) {
							return getGoogleAccessToken({
								accountId: freshAccount.accountId,
								rejectedToken,
								signal: requestSignal,
							})
						}
						freshAccount = await ensureFreshMicrosoftAccount({
							account: freshAccount,
							connectionState,
							shouldForceRefresh: rejectedToken !== undefined,
							signal: requestSignal,
						})
						return freshAccount.accessToken
					}
					const fetchEvents = (accessToken: string) => {
						requireCurrentAccount({ account: freshAccount, connectionState })
						return adapter.fetchUpcomingEvents({
							accessToken,
							accountId: freshAccount.accountId,
							signal: requestSignal,
							timeZone,
						})
					}
					const token = await resolveToken()
					let events: CalendarEvent[]
					try {
						events = await fetchEvents(token)
					} catch (caughtError) {
						if (
							!(caughtError instanceof CalendarReauthRequiredError) ||
							requestSignal.aborted
						)
							throw caughtError
						events = await fetchEvents(await resolveToken(token))
					}
					requestSignal.throwIfAborted()
					requireCurrentAccount({ account: freshAccount, connectionState })
					return {
						events,
						expiresAt: freshAccount.expiresAt,
						sessionId: freshAccount.sessionId ?? null,
					}
				} catch (caughtError) {
					requestSignal.throwIfAborted()
					requireCurrentAccount({ account: freshAccount, connectionState })
					if (caughtError instanceof CalendarReauthRequiredError) {
						freshAccount = await persistAccountIfCurrent({
							account: freshAccount,
							connectionState,
							signal: requestSignal,
							updatedAccount: { ...freshAccount, isSessionExpired: true },
						})
					}
					throw caughtError
				}
			},
			force: shouldForceRefresh,
			isFresh: (result) => {
				const current = synchronizeAccounts(connectionState).find(
					(candidate) =>
						candidate.accountId === account.accountId &&
						candidate.provider === account.provider,
				)
				return Boolean(
					current && isAccountEventsCurrent({ account: current, result }),
				)
			},
			key: getAccountEventsKey({ account, timeZone }),
			lockKey: `calendar-account:${account.provider}:${account.accountId}`,
			maxAgeMs,
			schema: sharedAccountEventsSchema,
			signal,
			validate: (result) => {
				requireCurrentAccount({ account: freshAccount, connectionState })
				if (!isAccountEventsCurrent({ account: freshAccount, result })) {
					throw new Error(
						'Calendar events did not match the connected account.',
					)
				}
			},
		})
		const current = synchronizeAccounts(connectionState).find(
			(candidate) =>
				candidate.accountId === account.accountId &&
				candidate.provider === account.provider,
		)
		if (!current || !isAccountEventsCurrent({ account: current, result })) {
			throw new CalendarAccountChangedError()
		}
		return { account: current, status: 'success' }
	} catch (caughtError) {
		if (signal.aborted) return { account: freshAccount, status: 'obsolete' }
		if (caughtError instanceof CalendarAccountChangedError) {
			return { account: freshAccount, status: 'obsolete' }
		}
		if (caughtError instanceof Error && caughtError.name === 'AbortError') {
			return { account: freshAccount, status: 'paused' }
		}
		try {
			requireCurrentAccount({ account: freshAccount, connectionState })
		} catch {
			return { account: freshAccount, status: 'obsolete' }
		}
		if (caughtError instanceof CalendarReauthRequiredError) {
			return { account: freshAccount, status: 'reauth' }
		}
		console.error('Calendar events fetch error:', caughtError)
		return { account: freshAccount, status: 'error' }
	}
}

class CalendarAccountChangedError extends Error {
	// A superseded session must not delay its replacement with retry backoff.
	name = 'AbortError'
}

const requireCurrentAccount = ({
	account,
	connectionState,
}: Readonly<{
	account: StoredCalendarAccount
	connectionState: ConnectionState
}>) => {
	const current = synchronizeAccounts(connectionState).find(
		(candidate) =>
			candidate.accountId === account.accountId &&
			candidate.provider === account.provider,
	)
	if (!current || !hasSameAccountCredentials(current, account))
		throw new CalendarAccountChangedError()
	return current
}

const persistAccountIfCurrent = async ({
	account,
	connectionState,
	signal,
	updatedAccount,
}: Readonly<{
	account: StoredCalendarAccount
	connectionState: ConnectionState
	signal: AbortSignal
	updatedAccount: StoredCalendarAccount
}>) => {
	await applyAccounts(
		connectionState,
		(accounts) => {
			const current = accounts.find(
				(candidate) =>
					candidate.accountId === account.accountId &&
					candidate.provider === account.provider,
			)
			if (!current || !hasSameAccountCredentials(current, account))
				throw new CalendarAccountChangedError()
			return accounts.map((candidate) =>
				candidate === current
					? { ...updatedAccount, category: current.category }
					: candidate,
			)
		},
		signal,
	)
	return updatedAccount
}

const startConnect = async (
	connectionState: ConnectionState,
	provider: CalendarProvider,
) => {
	const adapter = CALENDAR_PROVIDER_ADAPTERS[provider]
	if (!adapter.isConfigured()) {
		return
	}

	const previousAccounts = synchronizeAccounts(connectionState)
	connectionState.setError(null)
	connectionState.setIsConnecting(true)
	try {
		if (provider === CalendarProvider.Google) {
			const profile = await connectGoogleAccount()
			await addConnectedAccount(connectionState, {
				newTokens: {
					...profile,
					accessToken: '',
					expiresAt: 0,
					refreshToken: null,
				},
				previousAccounts,
				provider,
			})
			void loadEvents(connectionState)
			return
		}
		const { codeChallenge, codeVerifier } = await createPkcePair()
		const state = createRandomState()
		const redirectUri = getAuthRedirectUri()
		const authorizeUrl = buildMicrosoftAuthorizeUrl({
			codeChallenge,
			redirectUri,
			state,
		})

		if (!hasExtensionAuthSupport()) {
			// On the web build, the page round-trips through the provider's
			// consent screen; the mount effect completes the exchange after the
			// redirect.
			writePendingWebAuth({ codeVerifier, provider, redirectUri, state })
			window.location.assign(authorizeUrl)
			return
		}

		const callbackUrl = await launchExtensionAuthFlow({ url: authorizeUrl })
		const code = parseAuthCallbackCode({
			expectedState: state,
			url: callbackUrl,
		})
		const newTokens = await exchangeMicrosoftAuthorizationCode({
			code,
			codeVerifier,
			redirectUri,
		})
		await addConnectedAccount(connectionState, {
			newTokens,
			previousAccounts,
			provider,
		})
		void loadEvents(connectionState)
	} catch (caughtError) {
		if (!isUserCancelledAuthError(caughtError)) {
			console.error('Calendar sign-in error:', caughtError)
			connectionState.setError(CalendarConnectionError.AuthFailed)
		}
	} finally {
		connectionState.setIsConnecting(false)
	}
}

const completePendingWebAuth = async (connectionState: ConnectionState) => {
	const pendingAuth = readPendingWebAuth()
	if (!pendingAuth || hasExtensionAuthSupport()) {
		return
	}

	clearPendingWebAuth()

	const callbackUrl = window.location.href
	const callbackParams = new URL(callbackUrl).searchParams
	if (!callbackParams.has('code') && !callbackParams.has('error')) {
		return
	}

	window.history.replaceState(null, '', window.location.pathname)

	if (pendingAuth.provider !== CalendarProvider.Microsoft) return
	const previousAccounts = synchronizeAccounts(connectionState)
	connectionState.setIsConnecting(true)
	try {
		const code = parseAuthCallbackCode({
			expectedState: pendingAuth.state,
			url: callbackUrl,
		})
		const newTokens = await exchangeMicrosoftAuthorizationCode({
			code,
			codeVerifier: pendingAuth.codeVerifier,
			redirectUri: pendingAuth.redirectUri,
		})
		await addConnectedAccount(connectionState, {
			newTokens,
			previousAccounts,
			provider: pendingAuth.provider,
		})
		void loadEvents(connectionState)
	} catch (caughtError) {
		if (!isUserCancelledAuthError(caughtError)) {
			console.error('Calendar sign-in error:', caughtError)
			connectionState.setError(CalendarConnectionError.AuthFailed)
		}
	} finally {
		connectionState.setIsConnecting(false)
	}
}

// Reconnecting an already-connected account replaces its tokens and keeps its
// category; legacy entries without a real account id are matched by label
// within the same provider.
const addConnectedAccount = async (
	connectionState: ConnectionState,
	{
		newTokens,
		previousAccounts,
		provider,
	}: Readonly<{
		newTokens: ProviderTokens
		previousAccounts: StoredCalendarAccount[]
		provider: CalendarProvider
	}>,
) => {
	if (!connectionState.requestsRef.current.isMounted) return
	const accountId = newTokens.accountId ?? `account:${createRandomState()}`
	await applyAccounts(connectionState, (accounts) => {
		if (!connectionState.requestsRef.current.isMounted) {
			throw new CalendarAccountChangedError()
		}
		const existingAccount = accounts.find(
			(account) =>
				account.accountId === accountId ||
				(account.provider === provider &&
					account.accountLabel !== null &&
					account.accountLabel === newTokens.accountLabel),
		)
		const previousAccount = previousAccounts.find(
			(account) =>
				account.accountId === accountId ||
				(account.provider === provider &&
					account.accountLabel !== null &&
					account.accountLabel === newTokens.accountLabel),
		)
		if (
			previousAccount &&
			(!existingAccount ||
				previousAccount.sessionId !== existingAccount.sessionId)
		) {
			throw new CalendarAccountChangedError()
		}
		const connectedAccount: StoredCalendarAccount = {
			accessToken: newTokens.accessToken,
			accountId,
			accountLabel: newTokens.accountLabel,
			category: existingAccount?.category ?? CalendarAccountCategory.Personal,
			expiresAt: newTokens.expiresAt,
			isSessionExpired: false,
			provider,
			refreshToken: newTokens.refreshToken,
			sessionId: createRandomState(),
		}

		const updatedAccounts = existingAccount
			? accounts.map((account) =>
					account === existingAccount ? connectedAccount : account,
				)
			: [...accounts, connectedAccount]
		return provider === CalendarProvider.Google
			? clearGoogleReconnectNotice(updatedAccounts)
			: updatedAccounts
	})
}

const ensureFreshMicrosoftAccount = async ({
	account,
	connectionState,
	shouldForceRefresh = false,
	signal,
}: Readonly<{
	account: StoredCalendarAccount
	connectionState: ConnectionState
	shouldForceRefresh?: boolean
	signal: AbortSignal
}>) => {
	signal.throwIfAborted()
	requireCurrentAccount({ account, connectionState })
	if (
		!shouldForceRefresh &&
		account.expiresAt - TOKEN_EXPIRY_SKEW_MS > getCurrentTimestamp()
	)
		return account

	const refreshedTokens = await refreshMicrosoftTokens({
		previousTokens: account,
		signal,
	})
	signal.throwIfAborted()
	// Rotation must reach storage before event loading, while this account's
	// cross-tab lock is held, so its next owner always reads the latest token.
	return persistAccountIfCurrent({
		account,
		connectionState,
		signal,
		updatedAccount: {
			...account,
			accessToken: refreshedTokens.accessToken,
			expiresAt: refreshedTokens.expiresAt,
			refreshToken: refreshedTokens.refreshToken,
		},
	})
}

const isUserCancelledAuthError = (caughtError: unknown) =>
	caughtError instanceof CalendarAccountChangedError ||
	(caughtError instanceof Error &&
		/did not approve|cancel|access_denied/i.test(caughtError.message))
