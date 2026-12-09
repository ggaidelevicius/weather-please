import { afterEach, describe, expect, it, vi } from 'vitest'

import { CalendarReauthRequiredError } from '../calendar-reauth-error'
import {
	connectGoogleAccount,
	disconnectGoogleAccount,
	getGoogleAccessToken,
	isGoogleAuthConfigured,
} from '../google-auth'

const accountId = 'google-subject'
const scope = 'https://www.googleapis.com/auth/calendar.events.readonly'
const manifest = {
	oauth2: {
		client_id: '123-chrome.apps.googleusercontent.com',
		scopes: ['openid', 'email', scope],
	},
}

const stubChrome = () => {
	const identity = {
		clearAllCachedAuthTokens: vi.fn(async () => undefined),
		getAuthToken: vi.fn<() => Promise<unknown>>().mockResolvedValue({
			grantedScopes: ['openid', 'email', scope],
			token: 'access-token',
		}),
		removeCachedAuthToken: vi.fn(async () => undefined),
	}
	vi.stubGlobal('chrome', {
		identity,
		runtime: { getManifest: () => manifest },
	})
	return identity
}

afterEach(() => {
	vi.unstubAllGlobals()
})

describe('isGoogleAuthConfigured', () => {
	it('requires both the Chrome token API and a manifest client ID', () => {
		vi.stubGlobal('chrome', undefined)
		expect(isGoogleAuthConfigured()).toBe(false)
		vi.stubGlobal('chrome', {
			identity: { launchWebAuthFlow: vi.fn() },
			runtime: { getManifest: () => manifest },
		})
		expect(isGoogleAuthConfigured()).toBe(false)
		const identity = stubChrome()
		expect(isGoogleAuthConfigured()).toBe(true)
		vi.stubGlobal('chrome', { identity, runtime: { getManifest: () => ({}) } })
		expect(isGoogleAuthConfigured()).toBe(false)
	})
})

describe('connectGoogleAccount', () => {
	it('requests consent and returns only the profile identity', async () => {
		const { getAuthToken } = stubChrome()
		const fetchMock = vi
			.fn()
			.mockResolvedValue(
				Response.json({ email: 'alex@example.com', sub: accountId }),
			)
		vi.stubGlobal('fetch', fetchMock)

		await expect(connectGoogleAccount()).resolves.toEqual({
			accountId,
			accountLabel: 'alex@example.com',
		})
		expect(getAuthToken).toHaveBeenCalledWith({ interactive: true })
		expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
			'https://openidconnect.googleapis.com/v1/userinfo',
			{
				cache: 'no-store',
				headers: { Authorization: 'Bearer access-token' },
			},
		)
	})

	it.each([{ token: '' }, { grantedScopes: ['email'], token: 'access-token' }])(
		'rejects an unusable grant before loading a profile (%j)',
		async (grant) => {
			stubChrome().getAuthToken.mockResolvedValue(grant)
			const fetchMock = vi.fn()
			vi.stubGlobal('fetch', fetchMock)
			await expect(connectGoogleAccount()).rejects.toBeInstanceOf(
				CalendarReauthRequiredError,
			)
			expect(fetchMock).not.toHaveBeenCalled()
		},
	)

	it('rejects a profile without a stable Google account ID', async () => {
		stubChrome()
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(Response.json({ email: 'alex@example.com' })),
		)
		await expect(connectGoogleAccount()).rejects.toThrow()
	})

	it('reports a failed profile request', async () => {
		stubChrome()
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
		)
		await expect(connectGoogleAccount()).rejects.toThrow(/503/)
	})
})

describe('getGoogleAccessToken', () => {
	it('silently targets the saved account without prompting or fetching a profile', async () => {
		const { getAuthToken, removeCachedAuthToken } = stubChrome()
		getAuthToken.mockResolvedValue({ token: 'cached-token' })
		const fetchMock = vi.fn()
		vi.stubGlobal('fetch', fetchMock)
		await expect(
			getGoogleAccessToken({
				accountId,
				signal: new AbortController().signal,
			}),
		).resolves.toBe('cached-token')
		expect(getAuthToken).toHaveBeenCalledExactlyOnceWith({
			account: { id: accountId },
			interactive: false,
		})
		expect(removeCachedAuthToken).not.toHaveBeenCalled()
		expect(fetchMock).not.toHaveBeenCalled()
	})

	it('evicts a rejected token before asking Chrome for a replacement', async () => {
		const { getAuthToken, removeCachedAuthToken } = stubChrome()
		await expect(
			getGoogleAccessToken({
				accountId,
				rejectedToken: 'stale-token',
				signal: new AbortController().signal,
			}),
		).resolves.toBe('access-token')
		expect(removeCachedAuthToken).toHaveBeenCalledExactlyOnceWith({
			token: 'stale-token',
		})
		expect(removeCachedAuthToken).toHaveBeenCalledBefore(getAuthToken)
		expect(getAuthToken).toHaveBeenCalledWith({
			account: { id: accountId },
			interactive: false,
		})
	})

	it.each(['The user is not signed in.', 'OAuth2 not granted or revoked.'])(
		'requires reconnection when Chrome reports %s',
		async (message) => {
			stubChrome().getAuthToken.mockRejectedValue(new Error(message))
			await expect(
				getGoogleAccessToken({
					accountId,
					signal: new AbortController().signal,
				}),
			).rejects.toBeInstanceOf(CalendarReauthRequiredError)
		},
	)

	it('preserves transient failures without requiring reconnection', async () => {
		const error = new Error('Network error')
		stubChrome().getAuthToken.mockRejectedValue(error)
		await expect(
			getGoogleAccessToken({
				accountId,
				signal: new AbortController().signal,
			}),
		).rejects.toBe(error)
	})

	it('does not evict or request credentials after cancellation', async () => {
		const { getAuthToken, removeCachedAuthToken } = stubChrome()
		await expect(
			getGoogleAccessToken({
				accountId,
				rejectedToken: 'stale-token',
				signal: AbortSignal.abort(),
			}),
		).rejects.toMatchObject({ name: 'AbortError' })
		expect(removeCachedAuthToken).not.toHaveBeenCalled()
		expect(getAuthToken).not.toHaveBeenCalled()
	})

	it('discards a token returned after cancellation', async () => {
		const controller = new AbortController()
		stubChrome().getAuthToken.mockImplementation(async () => {
			controller.abort()
			return { token: 'late-token' }
		})
		await expect(
			getGoogleAccessToken({ accountId, signal: controller.signal }),
		).rejects.toMatchObject({ name: 'AbortError' })
	})
})

describe('disconnectGoogleAccount', () => {
	it('clears the extension’s cached Google grants', async () => {
		const { clearAllCachedAuthTokens } = stubChrome()
		await disconnectGoogleAccount()
		expect(clearAllCachedAuthTokens).toHaveBeenCalledOnce()
	})
})
