import { z } from 'zod'

import { CalendarReauthRequiredError } from './calendar-reauth-error'

type GoogleIdentity = {
	clearAllCachedAuthTokens: () => Promise<void>
	getAuthToken: (details: {
		account?: { id: string }
		interactive: boolean
	}) => Promise<unknown>
	removeCachedAuthToken: (details: { token: string }) => Promise<void>
}

declare const chrome:
	| undefined
	| {
			identity?: GoogleIdentity
			runtime?: { getManifest?: () => { oauth2?: { client_id?: string } } }
	  }

export const isGoogleAuthConfigured = (): boolean => getIdentity() !== null

export const connectGoogleAccount = async () => {
	const identity = getIdentity()
	if (!identity) throw new CalendarReauthRequiredError()
	const token = await requestToken(identity, { interactive: true })
	const profile = await readProfile(token)
	return { accountId: profile.sub, accountLabel: profile.email }
}

export const getGoogleAccessToken = async ({
	accountId,
	rejectedToken,
	signal,
}: Readonly<{
	accountId: string
	rejectedToken?: string
	signal: AbortSignal
}>): Promise<string> => {
	const identity = getIdentity()
	if (!identity) throw new CalendarReauthRequiredError()
	signal.throwIfAborted()
	if (rejectedToken) {
		await identity.removeCachedAuthToken({ token: rejectedToken })
		signal.throwIfAborted()
	}
	const token = await requestToken(identity, {
		account: { id: accountId },
		interactive: false,
	})
	signal.throwIfAborted()
	return token
}

export const disconnectGoogleAccount = async (): Promise<void> => {
	await getIdentity()?.clearAllCachedAuthTokens()
}

const getIdentity = (): GoogleIdentity | null =>
	typeof chrome !== 'undefined' &&
	typeof chrome?.identity?.getAuthToken === 'function' &&
	chrome.runtime?.getManifest?.().oauth2?.client_id
		? chrome.identity
		: null

const tokenSchema = z.object({
	grantedScopes: z.array(z.string()).optional(),
	token: z.string().min(1),
})

const requestToken = async (
	identity: GoogleIdentity,
	details: Parameters<GoogleIdentity['getAuthToken']>[0],
) => {
	let result: unknown
	try {
		result = await identity.getAuthToken(details)
	} catch (error) {
		if (
			!details.interactive &&
			error instanceof Error &&
			/not signed in|not granted|not approve|no grant|interaction required|user consent|invalid_grant|not found|sign.in required/i.test(
				error.message,
			)
		) {
			throw new CalendarReauthRequiredError()
		}
		throw error
	}
	const parsed = tokenSchema.safeParse(result)
	if (
		!parsed.success ||
		(parsed.data.grantedScopes &&
			!parsed.data.grantedScopes.includes(
				'https://www.googleapis.com/auth/calendar.events.readonly',
			))
	) {
		throw new CalendarReauthRequiredError()
	}
	return parsed.data.token
}

const profileSchema = z.object({
	email: z.string().min(1),
	sub: z.string().min(1),
})

const readProfile = async (token: string) => {
	const response = await fetch(
		'https://openidconnect.googleapis.com/v1/userinfo',
		{
			cache: 'no-store',
			headers: { Authorization: `Bearer ${token}` },
		},
	)
	if (!response.ok)
		throw new Error(`Google profile request failed: ${response.status}`)
	return profileSchema.parse(await response.json())
}
